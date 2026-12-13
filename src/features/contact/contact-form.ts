import { z } from 'zod';

import type { ContactInfo, ContactMessageBody, ContactTopic } from '@/api/contact';
import { ruleSchema } from '@/features/auth/schemas';
import { emailError, phoneError } from '@/features/auth/validation';
import type { Service } from '@/features/services/service-catalog';

/** Contact form rules, mirroring the backend (modules/contact/contact.validation.ts), which checks again. */

export const CONTACT_MESSAGE_MAX = 3000;

/** Full name in one field: letters, spaces, apostrophes, dots and dashes. */
export function fullNameError(value: string): string | null {
  const name = value.trim();
  if (!name) return 'الاسم مطلوب';
  if (name.length > 100) return 'الاسم يجب ألا يزيد عن 100 حرف';
  return /^[\p{L}\p{M} '’.-]+$/u.test(name) && (name.match(/\p{L}/gu)?.length ?? 0) >= 2 ? null : 'يرجى إدخال اسم صحيح (حروف فقط)';
}

const text = z.string();

/** `request`: what the customer asks for, "service:<id>" or "topic:<subject>". */
export const contactSchema = ruleSchema(
  { name: text, phone: text, email: text, request: text, message: text },
  {
    name: (v) => fullNameError(v.name),
    phone: (v) => phoneError(v.phone),
    email: (v) => (v.email.trim() ? emailError(v.email) : null),
    request: (v) => (v.request ? null : 'اختر نوع الخدمة المطلوبة'),
    message: (v) => (v.message.trim().length < 5 ? 'اكتب تفاصيل استفسارك (5 أحرف على الأقل)' : null),
  },
);
export type ContactValues = z.infer<typeof contactSchema>;

export const replySchema = ruleSchema({ body: text }, { body: (v) => (v.body.trim().length < 2 ? 'اكتب رسالتك' : null) });
export type ReplyValues = z.infer<typeof replySchema>;

/** The request body without its idempotency key. */
export function toMessageBody(values: ContactValues): Omit<ContactMessageBody, 'clientKey'> {
  const [kind, value = ''] = values.request.split(':');
  const email = values.email.trim();
  return {
    name: values.name.trim(),
    phone: values.phone.trim(),
    ...(email && { email }),
    ...(kind === 'service' ? { serviceId: value } : { topic: value as ContactTopic }),
    message: values.message.trim(),
  };
}

function findService(services: readonly Service[], id: string): Service | null {
  for (const service of services) {
    if (service.id === id) return service;
    const child = findService(service.children, id);
    if (child) return child;
  }
  return null;
}

/** Selected request of a booking button: its service or subject; '' when no longer offered. */
export function requestedValue(topics: ContactInfo['topics'], services: readonly Service[], params: { serviceId?: string; topic?: string }): string {
  if (params.serviceId) return findService(services, params.serviceId) ? `service:${params.serviceId}` : '';
  return topics.some((topic) => topic.value === params.topic) ? `topic:${params.topic}` : '';
}

/** What the customer can ask for: the subjects, the main services, and the service they came from. */
export function requestOptions(topics: ContactInfo['topics'], services: readonly Service[], requested: string) {
  const options = [
    ...topics.map((topic) => ({ value: `topic:${topic.value}`, label: topic.label })),
    ...services.filter((service) => service.id).map((service) => ({ value: `service:${service.id}`, label: service.title })),
  ];
  if (requested.startsWith('service:') && !options.some((option) => option.value === requested)) {
    const service = findService(services, requested.slice('service:'.length));
    if (service) options.push({ value: requested, label: service.title });
  }
  return options;
}

import { api } from '../client';
import type { Appointment, ReplyDestination } from '../requests';

/**
 * "تواصل معانا" (/api/contact). The contact details and social links are managed in the Dashboard
 * ("بيانات التواصل"); the app bundles none. Guests can send a message; the conversations are the
 * signed-in customer's own (the session decides, no user id is ever sent).
 */

/** One phone, WhatsApp number or email; `href` opens it (tel:, https://wa.me/, mailto:). */
export type ContactChannel = { id: string; label: string; value: string; href: string };
export type SocialLink = { id: string; label: string; icon: string; url: string };
export type ContactTopic = 'general' | 'consultation' | 'appointment' | 'quote';

export type ContactInfo = {
  phones: ContactChannel[];
  whatsapp: ContactChannel[];
  emails: ContactChannel[];
  address: { text: string; mapUrl: string | null } | null;
  socialLinks: SocialLink[];
  topics: { value: ContactTopic; label: string }[];
};

export type ContactMessageBody = {
  /** Idempotency key: a retry of the same submission is saved once. */
  clientKey: string;
  name: string;
  phone: string;
  email?: string;
  topic?: ContactTopic;
  serviceId?: string;
  message: string;
};

export type ContactStatus = 'new' | 'in_progress' | 'replied';

export type ConversationSummary = {
  id: string;
  number: string;
  status: ContactStatus;
  statusLabel: string;
  topicLabel: string;
  service: { id: string; title: string; path: string } | null;
  createdAt: string;
  lastMessageAt: string;
  lastAuthor: 'customer' | 'team';
  preview: string;
};

export type ConversationMessage = {
  id: string;
  author: 'customer' | 'team';
  body: string;
  /** Where the team sends the customer with this reply (same identifiers as notifications). */
  destination: ReplyDestination | null;
  appointment: Appointment | null;
  createdAt: string;
};

export type Conversation = ConversationSummary & { messages: ConversationMessage[] };
export type ConversationsPage = { items: ConversationSummary[]; page: number; limit: number; total: number; totalPages: number };

const path = (id: string) => `/contact/messages/${encodeURIComponent(id)}`;

export const contactApi = {
  info: () => api.get<ContactInfo>('/contact'),
  /** `id` only for a signed-in sender (a guest has no conversation to open). */
  send: (body: ContactMessageBody) => api.post<{ message: { number: string; id?: string } }>('/contact/messages', body),
  /** The Home screen's call-back form: signed-in customers only (guests get 401 AUTH_REQUIRED). */
  requestCallback: (body: ContactMessageBody) => api.post<{ message: { number: string; id?: string } }>('/contact/callback-requests', body),
  list: (params: { page: number; limit: number }) => api.get<ConversationsPage>('/contact/messages', { params }),
  get: (id: string) => api.get<{ message: Conversation }>(path(id)),
  reply: (id: string, body: string) => api.post<{ message: Conversation }>(`${path(id)}/replies`, { body }),
};

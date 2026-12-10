import type { FieldPath } from 'react-hook-form';
import { z } from 'zod';

import { isApiClientError } from '@/api';
import type { CreateReviewRequestBody, ReviewProfileDefaults } from '@/api/reviews';
import { normalizeEgyptianPhone, phoneError } from '@/features/auth/validation';
import { toAsciiDigits } from '@/utils/digits';

import { REVIEW_LIMITS } from './reviews-meta';

/**
 * The "طلب مراجعة مستندات" form: one React Hook Form form for every step, validated with Zod.
 * Rules mirror the backend (modules/reviews/reviews.validation.ts), which checks them again.
 */

const OBJECT_ID = /^[a-f0-9]{24}$/i;
export const isObjectId = (value: unknown): value is string => typeof value === 'string' && OBJECT_ID.test(value);

const SINGLE_LINE_CONTROL = /[\u0000-\u001f\u007f]/;

const requiredLine = (max: number, label: string, requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(2, requiredMessage)
    .max(max, `${label} يجب ألا يزيد عن ${max} حرف`)
    .refine((value) => !SINGLE_LINE_CONTROL.test(value), `${label} يحتوي على رموز غير مسموح بها`);

const optionalLine = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} يجب ألا يزيد عن ${max} حرف`)
    .refine((value) => !SINGLE_LINE_CONTROL.test(value), `${label} يحتوي على رموز غير مسموح بها`);

/** "YYYY-MM-DD", a real date from 2000 until today (Arabic digits accepted). */
export function noticeDateError(raw: string): string | null {
  const value = toAsciiDigits(raw.trim());
  if (!value) return null;
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return 'اكتب التاريخ بالصيغة 2026-03-15 (سنة-شهر-يوم)';
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || year < 2000) return 'تاريخ غير صالح';
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (date.getTime() > today.getTime()) return 'التاريخ لا يمكن أن يكون في المستقبل';
  return null;
}

const normalizeDate = (raw: string) => {
  const [year, month, day] = toAsciiDigits(raw.trim()).split('-');
  return `${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`;
};

export const requestFormSchema = z.object({
  description: z
    .string()
    .trim()
    .max(REVIEW_LIMITS.descriptionMax, `الوصف يجب ألا يزيد عن ${REVIEW_LIMITS.descriptionMax} حرف`),
  noticeReceivedAt: z.string().superRefine((value, ctx) => {
    const message = noticeDateError(value);
    if (message) ctx.addIssue({ code: 'custom', message });
  }),
  profile: z.object({
    fullName: requiredLine(120, 'الاسم', 'الاسم مطلوب'),
    companyRole: z
      .enum(['owner', 'finance', 'admin_hr', 'entrepreneur'])
      .nullable()
      .refine((value): boolean => value !== null, 'اختر صفتك في الشركة'),
    phone: z.string().superRefine((value, ctx) => {
      const message = phoneError(value);
      if (message) ctx.addIssue({ code: 'custom', message });
    }),
    governorate: requiredLine(60, 'المحافظة', 'المحافظة مطلوبة'),
    area: optionalLine(80, 'المنطقة'),
    companyName: optionalLine(120, 'اسم الشركة'),
    businessActivity: optionalLine(160, 'النشاط التجاري'),
    taxOffice: optionalLine(120, 'المأمورية الضريبية'),
    legalEntity: z.enum(['not_established', 'sole_professional', 'llc', 'jsc', 'partnership']).nullable(),
    transactionVolume: z.enum(['just_starting', 'under_1m', 'from_1m_to_20m', 'over_20m']).nullable(),
    accountingStatus: z.enum(['no_accountant', 'internal_accountant', 'change_auditor']).nullable(),
  }),
  contactPreference: z
    .enum(['whatsapp', 'call', 'office'])
    .nullable()
    .refine((value): boolean => value !== null, 'اختر طريقة التواصل المفضلة'),
  /** Saved documents chosen from "مستنداتي" (new uploads are tracked by the upload queue). */
  documentIds: z.array(z.string()),
});

export type RequestFormValues = z.infer<typeof requestFormSchema>;

export const EMPTY_REQUEST_FORM: RequestFormValues = {
  description: '',
  noticeReceivedAt: '',
  profile: {
    fullName: '',
    companyRole: null,
    phone: '',
    governorate: '',
    area: '',
    companyName: '',
    businessActivity: '',
    taxOffice: '',
    legalEntity: null,
    transactionVolume: null,
    accountingStatus: null,
  },
  contactPreference: null,
  documentIds: [],
};

/** Steps of the form, with the fields each one validates before moving on. */
export const REQUEST_STEPS: readonly { title: string; fields: FieldPath<RequestFormValues>[] }[] = [
  { title: 'تفاصيل الطلب', fields: ['description', 'noticeReceivedAt'] },
  {
    title: 'بياناتك',
    fields: [
      'profile.fullName',
      'profile.companyRole',
      'profile.phone',
      'profile.governorate',
      'profile.area',
      'profile.companyName',
      'profile.businessActivity',
      'profile.taxOffice',
      'profile.legalEntity',
      'profile.transactionVolume',
      'profile.accountingStatus',
    ],
  },
  { title: 'طريقة التواصل', fields: ['contactPreference'] },
  { title: 'المستندات', fields: ['documentIds'] },
  { title: 'مراجعة وإرسال', fields: [] },
];

/** Profile defaults (GET /profile-defaults) as form values. */
export function defaultsToValues(defaults: ReviewProfileDefaults): Pick<RequestFormValues, 'profile' | 'contactPreference'> {
  const p = defaults.profile;
  return {
    profile: {
      fullName: p.fullName ?? '',
      companyRole: p.companyRole,
      phone: p.phone ? p.phone.replace(/^\+20/, '0') : '',
      governorate: p.governorate ?? '',
      area: p.area ?? '',
      companyName: p.companyName ?? '',
      businessActivity: p.businessActivity ?? '',
      taxOffice: p.taxOffice ?? '',
      legalEntity: p.legalEntity,
      transactionVolume: p.transactionVolume,
      accountingStatus: p.accountingStatus,
    },
    contactPreference: defaults.contactPreference,
  };
}

/** Valid form values -> POST /api/review-requests body (empty optional fields omitted). */
export function toCreateBody(values: RequestFormValues, options: { clientKey: string; serviceId: string | null; documentIds: string[] }): CreateReviewRequestBody {
  const p = values.profile;
  const optional = (value: string) => value.trim() || undefined;
  return {
    clientKey: options.clientKey,
    ...(options.serviceId && { serviceId: options.serviceId }),
    ...(values.description.trim() && { description: values.description.trim() }),
    ...(values.noticeReceivedAt.trim() && { noticeReceivedAt: normalizeDate(values.noticeReceivedAt) }),
    contactPreference: values.contactPreference!,
    profile: {
      fullName: p.fullName.trim(),
      companyRole: p.companyRole!,
      phone: normalizeEgyptianPhone(p.phone) ?? p.phone.trim(),
      governorate: p.governorate.trim(),
      area: optional(p.area),
      companyName: optional(p.companyName),
      businessActivity: optional(p.businessActivity),
      taxOffice: optional(p.taxOffice),
      ...(p.legalEntity && { legalEntity: p.legalEntity }),
      ...(p.transactionVolume && { transactionVolume: p.transactionVolume }),
      ...(p.accountingStatus && { accountingStatus: p.accountingStatus }),
    },
    documents: options.documentIds.map((id) => ({ id })),
  };
}

const FORM_FIELDS = new Set<string>(REQUEST_STEPS.flatMap((step) => step.fields));

/**
 * 422 field errors of the API (keys like "profile.phone", "documents", "documents.0.id") -> form
 * fields, and the first step that has one. Anything else is a form-level message.
 */
export function mapServerErrors(error: unknown): { fields: [FieldPath<RequestFormValues>, string][]; formError: string | null; step: number | null } {
  if (!isApiClientError(error)) return { fields: [], formError: 'حدث خطأ غير متوقع، حاول مرة أخرى', step: null };
  const fields: [FieldPath<RequestFormValues>, string][] = [];
  const unmapped: string[] = [];
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = key === 'documents' || key.startsWith('documents.') ? 'documentIds' : key;
    if (FORM_FIELDS.has(field)) fields.push([field as FieldPath<RequestFormValues>, message]);
    else unmapped.push(message);
  }
  const steps = fields.map(([field]) => REQUEST_STEPS.findIndex((step) => step.fields.includes(field))).filter((index) => index >= 0);
  const step = steps.length ? Math.min(...steps) : null;
  const formError = fields.length && error.status === 422 ? (unmapped[0] ?? null) : (unmapped[0] ?? error.message);
  return { fields, formError, step };
}

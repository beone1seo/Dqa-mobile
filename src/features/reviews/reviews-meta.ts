import type { DocumentType } from '@/api/documents';
import type {
  AccountingStatus,
  CompanyRole,
  ContactPreference,
  LegalEntity,
  ReviewStatus,
  ReviewTimelineEvent,
  TransactionVolume,
} from '@/api/reviews';
import type { IconName } from '@/design-system';

/**
 * Options and Arabic labels of the review request ("طلبات المراجعة") enums. Values are the
 * backend's (modules/reviews/review.constants.ts); the API also returns its own labels, which the
 * screens prefer whenever a response carries them.
 */

type Option<T extends string> = { value: T; label: string };

export const REVIEW_STATUSES: readonly Option<ReviewStatus>[] = [
  { value: 'submitted', label: 'تم الاستلام' },
  { value: 'under_review', label: 'قيد المراجعة' },
  { value: 'info_required', label: 'مطلوب استكمال مستندات أو بيانات' },
  { value: 'reviewed', label: 'تمت المراجعة' },
  { value: 'offer_sent', label: 'تم إرسال عرض السعر' },
  { value: 'accepted', label: 'وافق العميل على العرض' },
  { value: 'rejected', label: 'رفض العميل العرض' },
  { value: 'completed', label: 'تم الانتهاء' },
];

/** Short chip labels of the list filter. */
export const STATUS_FILTERS: readonly { value: ReviewStatus | null; label: string }[] = [
  { value: null, label: 'الكل' },
  { value: 'submitted', label: 'تم الاستلام' },
  { value: 'under_review', label: 'قيد المراجعة' },
  { value: 'info_required', label: 'مطلوب استكمال' },
  { value: 'reviewed', label: 'تمت المراجعة' },
  { value: 'offer_sent', label: 'عرض سعر' },
  { value: 'accepted', label: 'تمت الموافقة' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'completed', label: 'تم الانتهاء' },
];

export const statusLabel = (status: string) => REVIEW_STATUSES.find((s) => s.value === status)?.label ?? status;

/** Badge colours by status: action required (orange), done (green), closed (grey), in progress (blue). */
export function statusTone(status: string): { background: string; text: string } {
  switch (status) {
    case 'info_required':
    case 'offer_sent':
      return { background: '#FDEEE6', text: '#AC3400' };
    case 'accepted':
    case 'completed':
    case 'reviewed':
      return { background: '#E6F4EC', text: '#12704A' };
    case 'rejected':
      return { background: '#F1F4F9', text: '#354766' };
    default:
      return { background: '#E3ECFF', text: '#142B4F' };
  }
}

export const CONTACT_PREFERENCES: readonly (Option<ContactPreference> & { icon: IconName })[] = [
  { value: 'whatsapp', label: 'رسالة واتساب', icon: 'send' },
  { value: 'call', label: 'مكالمة تليفونية', icon: 'call' },
  { value: 'office', label: 'حجز ميعاد في المكتب', icon: 'corporate_fare' },
];

export const COMPANY_ROLES: readonly Option<CompanyRole>[] = [
  { value: 'owner', label: 'صاحب الشركة / الشريك المدير' },
  { value: 'finance', label: 'مدير مالي / محاسب الشركة' },
  { value: 'admin_hr', label: 'مدير إداري / موارد بشرية' },
  { value: 'entrepreneur', label: 'رائد أعمال (تأسيس جديد)' },
];

export const LEGAL_ENTITIES: readonly Option<LegalEntity>[] = [
  { value: 'not_established', label: 'لسه مأسستش' },
  { value: 'sole_professional', label: 'منشأة فردية / نشاط مهني' },
  { value: 'llc', label: 'شركة ذات مسؤولية محدودة (ذ.م.م) / شخص واحد' },
  { value: 'jsc', label: 'شركة مساهمة مصرية (ش.م.م)' },
  { value: 'partnership', label: 'شركة أشخاص (تضامن / توصية)' },
];

export const TRANSACTION_VOLUMES: readonly Option<TransactionVolume>[] = [
  { value: 'just_starting', label: 'لسه ببدأ' },
  { value: 'under_1m', label: 'أقل من مليون جنيه' },
  { value: 'from_1m_to_20m', label: 'من 1 إلى 20 مليون جنيه' },
  { value: 'over_20m', label: 'أكثر من 20 مليون جنيه' },
];

export const ACCOUNTING_STATUSES: readonly Option<AccountingStatus>[] = [
  { value: 'no_accountant', label: 'لا يوجد محاسب حالياً (تأسيس جديد)' },
  { value: 'internal_accountant', label: 'يوجد محاسب داخلي وأحتاج مراجعة واعتماد' },
  { value: 'change_auditor', label: 'أرغب في تغيير المحاسب القانوني الحالي' },
];

export const DOCUMENT_TYPES: readonly Option<DocumentType>[] = [
  { value: 'commercial_register', label: 'السجل التجاري' },
  { value: 'tax_card', label: 'البطاقة الضريبية' },
  { value: 'form_19', label: 'نموذج 19' },
  { value: 'financial_statements', label: 'آخر ميزانية / قوائم مالية' },
  { value: 'notice', label: 'إخطار أو مطالبة' },
  { value: 'other', label: 'مستند آخر' },
];

export const labelOf = <T extends string>(options: readonly Option<T>[], value: T | null | undefined) =>
  value ? (options.find((option) => option.value === value)?.label ?? value) : null;

/** Limits of the backend (reviews.validation.ts). */
export const REVIEW_LIMITS = {
  descriptionMax: 2000,
  messageMax: 3000,
  documentsPerCall: 20,
  documentNoteMax: 500,
  rejectReasonMax: 1000,
} as const;

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** "12 مارس 2026" (Arabic month, Latin digits, as on the documents cards). */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "12 مارس 2026 · 14:05". */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${formatDate(iso)} · ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "15,000 جنيه" (Latin digits). */
export function formatMoney(amount: number): string {
  const fixed = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const [whole, fraction] = fixed.split('.');
  return `${whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${fraction ? `.${fraction}` : ''} جنيه`;
}

/** Wording of one timeline entry. */
export function timelineText(event: ReviewTimelineEvent): string {
  const count = event.data.documentCount;
  switch (event.type) {
    case 'created':
      return 'تم إرسال الطلب';
    case 'documents_added':
      return count ? `تمت إضافة ${count} ${count === 1 ? 'مستند' : 'مستندات'}` : 'تمت إضافة مستندات';
    case 'status_changed':
      return event.toStatusLabel ? `الحالة: ${event.toStatusLabel}` : 'تم تحديث حالة الطلب';
    case 'customer_message':
      return 'أرسلت رداً';
    case 'admin_message':
      return 'رسالة من فريق دقة';
    case 'info_requested':
      return 'طلب فريق دقة استكمال مستندات أو بيانات';
    case 'offer_sent':
      return event.data.offerVersion ? `تم إرسال عرض السعر (إصدار ${event.data.offerVersion})` : 'تم إرسال عرض السعر';
    case 'offer_accepted':
      return 'وافقت على عرض السعر';
    case 'offer_rejected':
      return 'رفضت عرض السعر';
    case 'document_removed':
      return event.data.fileName ? `حذفت المستند "${event.data.fileName}" من مستنداتك` : 'حذفت أحد مستندات الطلب';
    case 'file_visibility_changed':
      return event.data.fileName ? `ملف جديد متاح: ${event.data.fileName}` : 'ملف جديد متاح';
    default:
      return event.toStatusLabel ?? 'تحديث على الطلب';
  }
}

/** Idempotency key of one request form session (8-64 [A-Za-z0-9_-]). */
export function newClientKey(): string {
  const random = globalThis.crypto?.randomUUID?.();
  if (random) return random.replace(/-/g, '');
  let key = Date.now().toString(36);
  while (key.length < 32) key += Math.random().toString(36).slice(2);
  return key.slice(0, 32);
}

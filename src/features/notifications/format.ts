import type { InboxNotification } from '@/api/notifications';
import type { IconName } from '@/design-system';

/** Display helpers shared by the notification panel and the notifications screen. */
const TYPE_ICONS: Record<string, IconName> = {
  account_created: 'celebration',
  new_login: 'login',
  password_changed: 'key',
  password_reset: 'lock_reset',
  campaign: 'notifications_active',
  contact_reply: 'chat',
  contact_message_submitted: 'mail',
  contact_customer_replied: 'chat',
  documents_uploaded: 'upload_file',
};

/** Review request notifications (category 'review'): the request icon, or what the update is about. */
const REVIEW_ICONS: Record<string, IconName> = {
  review_request_info_required: 'notification_important',
  review_request_offer_sent: 'request_quote',
  review_request_message: 'mail',
  review_request_completed: 'check_circle',
  review_request_deliverable_added: 'download',
};

export const iconOf = (notification: InboxNotification): IconName =>
  TYPE_ICONS[notification.type] ??
  (notification.category === 'security' ? 'shield' : notification.category === 'review' ? REVIEW_ICONS[notification.type] ?? 'fact_check' : 'notifications');

const plural = (n: number, one: string, two: string, few: string, many: string) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);

/** "منذ 5 دقائق", "منذ ساعة", "أمس", "منذ 3 أيام", then the date (as in reference 25). */
export function relativeTime(iso: string, now = Date.now()): string {
  const date = new Date(iso);
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 60) return 'الآن';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `منذ ${plural(minutes, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `منذ ${plural(hours, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'أمس';
  if (days < 7) return `منذ ${plural(days, 'يوم', 'يومين', 'أيام', 'يوماً')}`;
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export const badgeText = (count: number) => (count > 99 ? '99+' : String(count));

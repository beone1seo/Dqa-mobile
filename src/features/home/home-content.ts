import type { IconName } from '@/design-system';

/**
 * Static marketing copy of the Home screen (design reference "home screen", Design B).
 * This is product copy, not data: no service catalogue API exists yet. When one is added,
 * replace HOME_SERVICES with the API data in use-home.ts; the components only take props.
 */

export type HomeService = {
  id: string;
  title: string;
  icon: IconName;
  /** Extra words matched by the search field. */
  keywords: string;
};

export const HOME_SERVICES: readonly HomeService[] = [
  { id: 'company-formation', title: 'تأسيس الشركات والتعديلات القانونية', icon: 'corporate_fare', keywords: 'تأسيس شركة سجل تجاري تعديل قانوني' },
  { id: 'tax-inspection', title: 'الفحص الضريبي', icon: 'fact_check', keywords: 'ضريبة ضرائب فحص' },
  { id: 'financial-statements', title: 'إعداد ومراجعة الميزانيات', icon: 'account_balance', keywords: 'ميزانية قوائم مالية مراجعة محاسبة' },
  { id: 'tax-returns', title: 'الإقرارات الضريبية', icon: 'receipt_long', keywords: 'إقرار ضريبي قيمة مضافة دخل' },
];

export type HomeHighlight = { id: string; title: string; text: string; icon: IconName };

export const WHY_DQA: readonly HomeHighlight[] = [
  { id: 'expertise', title: 'خبرة متخصصة', text: 'فريق من الخبراء في المجالات المالية والضريبية.', icon: 'workspace_premium' },
  { id: 'integrated', title: 'حلول متكاملة', text: 'خدمات متنوعة في مكان واحد.', icon: 'hub' },
  { id: 'follow-up', title: 'متابعة مستمرة', text: 'نتابع معاك طلبك خطوة بخطوة.', icon: 'track_changes' },
  { id: 'trust', title: 'ثقة واحترافية', text: 'نساعدك على اتخاذ قرارات مالية سليمة.', icon: 'verified' },
];

export const HEALTH_CHECK = {
  badge: '30 ثانية فقط',
  title: 'الفحص الصحي السريع للشركة',
  text: 'اطمّن على موقف شركتك القانوني والضريبي في 30 ثانية.',
  action: 'ابدأ الفحص الآن',
} as const;

/** Shown for actions whose screens are not part of the app yet. */
export const COMING_SOON = {
  title: 'قريباً',
  message: 'هذه الخدمة قيد التجهيز وستتوفر قريباً في تطبيق دقة.',
} as const;

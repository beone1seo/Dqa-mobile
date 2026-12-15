import type { IconName } from '@/design-system';


/** One card of Home's "خدماتنا" grid (built from a main service of the backend catalogue). */
export type HomeService = {
  id: string;
  title: string;
  icon: IconName;
  /** Card image (full URL) when the service is pictured by an image in the Admin Dashboard; null = icon. */
  imageUri: string | null;
  /** Extra words matched by the search field. */
  keywords: string;
};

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

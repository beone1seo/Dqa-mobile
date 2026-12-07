import type { ImageSource } from 'expo-image';

/** A run of title text. Accent runs are highlighted in brand orange; Latin runs use the Latin typeface. */
export type TitleSegment = { text: string; accent?: boolean; latin?: boolean };

export type OnboardingSlide = {
  key: string;
  image: ImageSource | number;
  title: TitleSegment[];
  body: string;
};

/** Onboarding pages in their approved order (design screens 2, 3 and 4). */
export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    key: 'services',
    image: require('@/assets/images/onboarding/onboarding-services.webp'),
    title: [{ text: 'كل خدماتك ' }, { text: 'المالية', accent: true }, { text: '\nفي مكان واحد' }],
    body: 'اكتشف خدمات DQA المالية والضريبية والقانونية، واحصل على الدعم الذي تحتاجه لإدارة أعمالك بثقة.',
  },
  {
    key: 'assessment',
    image: require('@/assets/images/onboarding/onboarding-assessment.webp'),
    title: [{ text: 'حدد احتياجاتك ' }, { text: 'بسهولة', accent: true }],
    body: 'أجب عن مجموعة من الأسئلة البسيطة لتساعدك في تحديد حالتك واختيار الخدمات المناسبة لاحتياجاتك.',
  },
  {
    key: 'journey',
    image: require('@/assets/images/onboarding/onboarding-journey.webp'),
    title: [{ text: 'ابدأ رحلتك مع ' }, { text: 'DQA', accent: true, latin: true }],
    body: 'احصل على توصيات واضحة، وتعرّف على الخطوات التالية للوصول إلى الحل المناسب.',
  },
];

export const ONBOARDING_COPY = {
  skip: 'تخطي',
  next: 'التالي',
  start: 'ابدأ الآن',
} as const;

/** Intrinsic aspect ratio of the onboarding artwork (1200 x 896). */
export const ONBOARDING_IMAGE_ASPECT = 1200 / 896;

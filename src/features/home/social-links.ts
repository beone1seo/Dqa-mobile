/**
 * DQA social media channels shown at the bottom of the Home screen, in display order
 * (TikTok last, as required).
 *
 * The official account URLs are not part of the project yet: set each `url` (a public https link,
 * not a secret) to make its icon open the account. Until then the icon is shown but disabled.
 */
export type SocialChannel = {
  id: 'facebook' | 'instagram' | 'linkedin' | 'whatsapp' | 'tiktok';
  label: string;
  icon: number;
  url: string | null;
};

export const SOCIAL_CHANNELS: readonly SocialChannel[] = [
  { id: 'facebook', label: 'فيسبوك', icon: require('@/assets/images/social/facebook.svg'), url: null },
  { id: 'instagram', label: 'إنستجرام', icon: require('@/assets/images/social/instagram.svg'), url: null },
  { id: 'linkedin', label: 'لينكدإن', icon: require('@/assets/images/social/linkedin.svg'), url: null },
  { id: 'whatsapp', label: 'واتساب', icon: require('@/assets/images/social/whatsapp.svg'), url: null },
  { id: 'tiktok', label: 'تيك توك', icon: require('@/assets/images/social/tiktok.svg'), url: null },
];


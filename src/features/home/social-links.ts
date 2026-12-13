/**
 * Icons of the social links (the links themselves, their names and order come from the Dashboard:
 * GET /api/contact). Same keys as the backend's SOCIAL_ICONS and the website.
 */
const WEBSITE: number = require('@/assets/images/social/website.svg');
const SOCIAL_ICONS: Record<string, number> = {
  facebook: require('@/assets/images/social/facebook.svg'),
  instagram: require('@/assets/images/social/instagram.svg'),
  linkedin: require('@/assets/images/social/linkedin.svg'),
  tiktok: require('@/assets/images/social/tiktok.svg'),
  whatsapp: require('@/assets/images/social/whatsapp.svg'),
  youtube: require('@/assets/images/social/youtube.svg'),
  x: require('@/assets/images/social/x.svg'),
  telegram: require('@/assets/images/social/telegram.svg'),
  website: WEBSITE,
};

/** Asset of an icon key; one this app version does not know gets the neutral website icon. */
export const socialIcon = (key: string): number => SOCIAL_ICONS[key] ?? WEBSITE;

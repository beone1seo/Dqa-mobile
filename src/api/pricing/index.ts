import { api } from '../client';

/**
 * "أسعارنا" (GET /api/pricing, public): the page texts and the active price sections with their
 * active items, in the order set in the Admin Dashboard ("إدارة الأسعار"). The website reads the
 * same API; the app bundles no price or text.
 */
export type PricingItem = { id: string; title: string; amount: number; period: string; badge: string; note: string };

export type PricingSection = {
  id: string;
  title: string;
  shortTitle: string;
  /** Material Symbols name from the catalogue's allowed icons. */
  icon: string;
  tone: 'orange' | 'navy';
  /** "list" = rows separated by dividers, "cards" = package cards. */
  layout: 'list' | 'cards';
  /** Opened when the screen opens. */
  expanded: boolean;
  items: PricingItem[];
};

export type PricingSettings = {
  badge: string;
  tagline: string;
  heading: string;
  intro: string;
  note: string;
  currency: string;
  ctaTitle: string;
  ctaText: string;
  ctaLabel: string;
};

export type Pricing = { settings: PricingSettings; sections: PricingSection[] };

export const pricingApi = {
  get: () => api.get<Pricing>('/pricing'),
};

import type { Href } from 'expo-router';

/** A page key as the backend writes it ("about", "terms", "page-1a2b3c4d"). */
const PAGE_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isPageKey = (value: unknown): value is string => typeof value === 'string' && value.length <= 60 && PAGE_KEY.test(value);

/**
 * Screen of a content page by its stable key. The system pages keep their own screens (same
 * routes as before); every other page opens the generic screen, which draws it with its layout.
 * Slugs (website addresses) are never used for navigation in the app, so a slug change in the
 * Dashboard never breaks a menu entry or a notification.
 */
export function pageRoute(key: string): Href {
  if (key === 'about') return '/about';
  if (key === 'terms') return '/legal/terms';
  if (key === 'privacy') return '/legal/privacy';
  return { pathname: '/pages/[key]', params: { key } };
}

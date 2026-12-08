import type { Href } from 'expo-router';

import type { NotificationDestination } from '@/api/notifications';

/**
 * Notification deep links. The backend stores a stable destination identifier with each
 * notification (backend: notification-destinations.ts), never a URL; this is the app's single
 * mapping from those identifiers to Expo Router screens (the website keeps its own mapping to its
 * routes). Unknown identifiers fall back to the inbox.
 */
const OBJECT_ID = /^[a-f0-9]{24}$/i;

export const isNotificationId = (value: unknown): value is string => typeof value === 'string' && OBJECT_ID.test(value);

export function destinationHref(destination: NotificationDestination | undefined): Href {
  switch (destination?.screen) {
    case 'home':
      return '/';
    case 'terms':
      return '/legal/terms';
    case 'privacy':
      return '/legal/privacy';
    case 'notifications':
    default: {
      const id = destination?.params?.id;
      return isNotificationId(id) ? { pathname: '/notifications', params: { focus: id } } : '/notifications';
    }
  }
}

/** Screen opened by a tapped push notification: the inbox resolves it, then opens its destination. */
export const openNotificationHref = (id: string): Href => ({ pathname: '/notifications', params: { open: id } });

import type { Href } from 'expo-router';
import { Linking } from 'react-native';

import type { NotificationDestination } from '@/api/notifications';
import { isPageKey, pageRoute } from '@/features/pages/page-routes';

/**
 * Notification deep links. The backend stores a stable destination identifier with each
 * notification (backend: notification-destinations.ts), never a URL; this is the app's single
 * mapping from those identifiers to Expo Router screens (the website keeps its own mapping to its
 * routes). Unknown identifiers fall back to the inbox.
 */
const OBJECT_ID = /^[a-f0-9]{24}$/i;

export const isNotificationId = (value: unknown): value is string => typeof value === 'string' && OBJECT_ID.test(value);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Service / sub-service screen from its slug path ("company-formation/new-company", refreshed by
 * the backend when the notification is sent) and its stable id: if the path is no longer current
 * (a slug changed later), the screen finds the service by id, or resolves the old address.
 */
function serviceHref(path: unknown, id: unknown): Href {
  const parts = typeof path === 'string' ? path.split('/') : [];
  const [serviceId, ...rest] = parts;
  if (!serviceId || parts.length > 8 || !parts.every((part) => SLUG.test(part))) return '/services';
  const stable = isNotificationId(id) ? { id } : {};
  return rest.length
    ? { pathname: '/services/[serviceId]/[...path]', params: { serviceId, path: rest, ...stable } }
    : { pathname: '/services/[serviceId]', params: { serviceId, ...stable } };
}

/** External https link of an admin announcement (no credentials), or null. */
export function externalLinkOf(destination: NotificationDestination | undefined): string | null {
  if (destination?.screen !== 'link') return null;
  const value = destination.params?.url;
  if (typeof value !== 'string' || !/^https:\/\/[^\s"'<>\\@]+$/i.test(value)) return null;
  return value;
}

/** Opens an external link in the browser; false when there is nothing to open. */
export async function openExternalDestination(destination: NotificationDestination | undefined): Promise<boolean> {
  const url = externalLinkOf(destination);
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Optional service (stable id) of a form destination. */
function serviceIdOf(destination: { params?: Record<string, unknown> }): { serviceId?: string } {
  const id = destination.params?.serviceId;
  return isNotificationId(id) ? { serviceId: id } : {};
}

export function destinationHref(destination: NotificationDestination | undefined): Href {
  switch (destination?.screen) {
    case 'home':
      return '/';
    case 'services':
      return '/services';
    case 'service':
      return serviceHref(destination.params?.path, destination.params?.serviceId);
    case 'page': {
      // A content page by its stable key (its screen loads it; never by its website address).
      const key = destination.params?.key;
      return isPageKey(key) ? pageRoute(key) : '/';
    }
    case 'health-check':
      return '/services/health-check';
    case 'terms':
      return '/legal/terms';
    case 'privacy':
      return '/legal/privacy';
    case 'review-request': {
      // A request of the signed-in customer: its details screen (the list when the id is invalid);
      // "focus=documents" goes straight to its documents.
      const id = destination.params?.id;
      const focus = destination.params?.focus === 'documents' ? { focus: 'documents' } : {};
      return isNotificationId(id) ? { pathname: '/reviews/[id]', params: { id, ...focus } } : '/requests';
    }
    case 'review-form':
      return { pathname: '/reviews/new', params: serviceIdOf(destination) };
    case 'contact':
      return { pathname: '/contact', params: serviceIdOf(destination) };
    case 'contact-message': {
      // The exact conversation with DQA (the list when the id is invalid).
      const id = destination.params?.id;
      return isNotificationId(id) ? { pathname: '/messages/[id]', params: { id } } : { pathname: '/requests', params: { section: 'messages' } };
    }
    case 'documents-upload':
      return '/documents/new';
    case 'complete-profile':
      return '/profile/complete';
    // Admin destinations (admin-...) are Dashboard pages: the app opens the notification itself.
    case 'notifications':
    default: {
      const id = destination?.params?.id;
      return isNotificationId(id) ? { pathname: '/notifications', params: { focus: id } } : '/notifications';
    }
  }
}

/** Screen opened by a tapped push notification: the inbox resolves it, then opens its destination. */
export const openNotificationHref = (id: string): Href => ({ pathname: '/notifications', params: { open: id } });

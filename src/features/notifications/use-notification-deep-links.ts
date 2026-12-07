import { router, type Href } from 'expo-router';
import { addNotificationResponseReceivedListener, clearLastNotificationResponse, getLastNotificationResponse, type Notification } from 'expo-notifications';
import { useEffect } from 'react';

/** Only in-app paths ("/something") are followed; anything else is ignored. */
function routeOf(notification: Notification): Href | null {
  const url = notification.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? (url as Href) : null;
}

/**
 * Opens the screen named by a tapped notification (`data.url`), both when the tap launched the
 * app (cold start) and while it is running. Mount it once the navigator is ready.
 */
export function useNotificationDeepLinks(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const open = (notification: Notification) => {
      const route = routeOf(notification);
      if (!route) return;
      router.push(route);
      clearLastNotificationResponse();
    };

    const launch = getLastNotificationResponse();
    if (launch?.notification) open(launch.notification);

    const subscription = addNotificationResponseReceivedListener((response) => open(response.notification));
    return () => subscription.remove();
  }, [enabled]);
}

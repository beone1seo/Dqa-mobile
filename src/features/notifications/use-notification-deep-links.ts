import { router } from 'expo-router';
import { addNotificationResponseReceivedListener, clearLastNotificationResponse, getLastNotificationResponse, type NotificationResponse } from 'expo-notifications';
import { useEffect } from 'react';

import { isNotificationId, openNotificationHref } from './destinations';

/** Responses already handled in this app run (same tap delivered twice: launch + listener). */
const handled = new Set<string>();

/**
 * Opens the notification a push tap refers to (`data.notificationId`), whether the tap launched the
 * app from a closed state, brought it back from the background, or happened while it was open.
 *
 *  - Runs only once the app is ready and signed in (`enabled`): after a cold start the session is
 *    restored first; if the user must log in, the tap stays pending (the last response is kept by
 *    the OS) and is opened right after login.
 *  - The inbox screen resolves the id, marks it read and opens its destination through the central
 *    mapping (destinations.ts); deleted or foreign notifications are explained there.
 *  - Each response is processed once, so the same tap never navigates twice.
 */
export function useNotificationDeepLinks(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const open = (response: NotificationResponse | null) => {
      if (!response) return;
      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handled.has(key)) return;
      handled.add(key);
      clearLastNotificationResponse();
      const id = response.notification.request.content.data?.notificationId;
      if (isNotificationId(id)) router.push(openNotificationHref(id));
    };

    open(getLastNotificationResponse());
    const subscription = addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [enabled]);
}

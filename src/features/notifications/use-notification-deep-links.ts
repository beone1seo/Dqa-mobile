import { router } from 'expo-router';
import { addNotificationResponseReceivedListener, clearLastNotificationResponse, getLastNotificationResponse, type NotificationResponse } from 'expo-notifications';
import { useEffect } from 'react';

import { isNotificationId, openNotificationHref } from './destinations';

/** Responses already handled in this app run (same tap delivered twice: launch + listener). */
const handled = new Set<string>();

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

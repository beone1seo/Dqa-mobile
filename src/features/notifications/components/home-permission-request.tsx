import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState, type NativeEventSubscription } from 'react-native';

import { usePushNotifications } from '@/context/push-notifications-context';

/** Short pause after Home is visible, so the OS dialog never appears over a screen transition. */
const DELAY_MS = 500;

/**
 * Requests the notification permission with the native OS dialog as soon as the user is on the
 * Home screen after onboarding and the brand splash (guest, after login or after registration),
 * only while the permission is undetermined and only once per installation (see requestOnHome).
 * The system dialog needs the app on screen: if the app is in the background when the pause ends,
 * the request waits until it is back. Never blocks Home. Renders nothing.
 */
export function HomePermissionRequest({ allowed }: { allowed: boolean }) {
  const pathname = usePathname();
  // Stable: the pause below is never restarted by session / inbox updates.
  const { requestOnHome } = usePushNotifications();
  const onHome = allowed && pathname === '/';

  useEffect(() => {
    if (!onHome) return undefined;
    let subscription: NativeEventSubscription | null = null;
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') {
        void requestOnHome();
        return;
      }
      subscription = AppState.addEventListener('change', (state) => {
        if (state !== 'active') return;
        subscription?.remove();
        subscription = null;
        void requestOnHome();
      });
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
      subscription?.remove();
    };
  }, [onHome, requestOnHome]);

  return null;
}

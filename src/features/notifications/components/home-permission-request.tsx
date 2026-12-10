import { usePathname } from 'expo-router';
import { useEffect } from 'react';

import { usePushNotifications } from '@/context/push-notifications-context';

/** Short pause after Home is visible, so the OS dialog never appears over a screen transition. */
const DELAY_MS = 500;

/**
 * Requests the notification permission with the native OS dialog as soon as the user is on the
 * Home screen (after the brand splash), only while the permission is undetermined and only once per
 * installation (see requestOnHome). Never blocks Home: the request runs after it is shown. Renders nothing.
 */
export function HomePermissionRequest({ allowed }: { allowed: boolean }) {
  const pathname = usePathname();
  const { requestOnHome } = usePushNotifications();
  const onHome = allowed && pathname === '/';

  useEffect(() => {
    if (!onHome) return undefined;
    const timer = setTimeout(() => void requestOnHome(), DELAY_MS);
    return () => clearTimeout(timer);
  }, [onHome, requestOnHome]);

  return null;
}

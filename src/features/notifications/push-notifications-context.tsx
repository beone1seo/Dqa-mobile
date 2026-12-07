import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';

import { notificationsApi } from './notifications-api';
import {
  getPushToken,
  onPushTokenChange,
  PUSH_PLATFORM,
  pushUnavailableReason,
  readPermission,
  requestPermission,
  type PushPermission,
} from './push-registration';
import { readInstallationId, readPushPreference, writePushPreference, type PushPreference } from './push-storage';

type PushContextValue = {
  permission: PushPermission | null;
  /** True when the intro should be offered: in the app, never answered, OS prompt still possible. */
  shouldPrompt: boolean;
  busy: boolean;
  enable: () => Promise<void>;
  dismiss: () => void;
};

const PushContext = createContext<PushContextValue | null>(null);

/** Registers the Expo token for the current session: the user when signed in, otherwise as a guest. */
async function registerToken(): Promise<void> {
  const token = await getPushToken();
  if (!token) return;
  await notificationsApi.registerExpoToken({ installationId: await readInstallationId(), platform: PUSH_PLATFORM, token });
}

/**
 * Push notifications on mobile.
 *
 *  - Case A (after a successful login) and case B (after "continue as guest") both land in the
 *    app with status 'authenticated' / 'guest'; the intro is then offered once.
 *  - The OS dialog is only shown after the user taps "Enable" in the intro.
 *  - "Not now" or an OS denial is remembered, so the intro is never repeated.
 *  - With permission granted, the token is (re-)registered on every session change, which moves the
 *    device between the user and guest scopes on the server, and whenever the OS rotates it.
 */
export function PushNotificationsProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [preference, setPreference] = useState<PushPreference | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([readPermission(), readPushPreference()]).then(([current, stored]) => {
      if (cancelled) return;
      setPermission(current);
      setPreference(stored);
    });
    // The user may change the permission in the system settings while the app is in background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermission().then((current) => !cancelled && setPermission(current));
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  const inApp = status === 'guest' || status === 'authenticated';
  const registering = permission === 'granted' && preference !== undefined && preference !== 'dismissed' && status !== 'loading';

  useEffect(() => {
    if (!registering) return;
    const sync = () =>
      registerToken().catch((error: unknown) => {
        // Never logs the token itself; retried on the next session change or launch.
        if (__DEV__) console.warn('[push] token registration failed:', (error as Error)?.message);
      });
    void sync();
    return onPushTokenChange(() => void sync());
  }, [registering, status]);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const result = await requestPermission();
      const next: PushPreference = result === 'granted' ? 'enabled' : 'dismissed';
      await writePushPreference(next);
      setPermission(result);
      setPreference(next);
      if (__DEV__ && result === 'granted' && pushUnavailableReason()) {
        console.warn(`[push] permission granted, but remote push is unavailable in this build (${pushUnavailableReason()}). Use a development build with an EAS project id.`);
      }
    } catch {
      await writePushPreference('dismissed');
      setPreference('dismissed');
    } finally {
      setBusy(false);
    }
  }, []);

  const dismiss = useCallback(() => {
    void writePushPreference('dismissed');
    setPreference('dismissed');
  }, []);

  const value = useMemo<PushContextValue>(
    () => ({
      permission,
      shouldPrompt: inApp && pushUnavailableReason() !== 'web' && permission === 'undetermined' && preference === null,
      busy,
      enable,
      dismiss,
    }),
    [permission, inApp, preference, busy, enable, dismiss],
  );

  return <PushContext value={value}>{children}</PushContext>;
}

export function usePushNotifications(): PushContextValue {
  const value = use(PushContext);
  if (!value) throw new Error('usePushNotifications must be used inside <PushNotificationsProvider>');
  return value;
}

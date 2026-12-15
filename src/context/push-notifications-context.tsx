import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { isApiClientError } from '@/api';
import { notificationsApi } from '@/api/notifications';
import { useAuth } from '@/context/auth-context';
import { useInbox } from '@/context/inbox-context';
import {
  getPushToken,
  onPushTokenChange,
  PUSH_PLATFORM,
  pushUnavailableReason,
  readPermission,
  requestPermission,
  type PushPermission,
} from '@/features/notifications/push-registration';
import {
  readAutoRequestDone,
  readInstallationId,
  readPushPreference,
  writeAutoRequestDone,
  writePushPreference,
  type PushPreference,
} from '@/features/notifications/push-storage';

export type PushNotice = { tone: 'info' | 'error'; text: string } | null;

type PushContextValue = {
  permission: PushPermission | null;
  enabled: boolean;
  /** Signed in and push turned off for the account (possibly from the website). */
  accountOff: boolean;
  /** Push cannot work in this build (Expo Go, web, no EAS project id). */
  unavailable: boolean;
  busy: boolean;
  notice: PushNotice;
  enable: () => Promise<void>;
  requestDuringOnboarding: () => Promise<void>;
  disable: () => Promise<void>;
  /** Opens the app's page in the system settings (to allow notifications after a denial). */
  openSystemSettings: () => void;
};

const PushContext = createContext<PushContextValue | null>(null);

let onboardingRequestStarted = false;

/** Registers the Expo token for the current session: the user when signed in, otherwise as a guest. */
async function registerToken(): Promise<void> {
  const token = await getPushToken();
  if (!token) return;
  await notificationsApi.registerExpoToken({ installationId: await readInstallationId(), platform: PUSH_PLATFORM, token });
}

/** Removes this device's token from the server (it stops receiving push). */
async function unregisterToken(): Promise<void> {
  const token = await getPushToken().catch(() => null);
  if (!token) return;
  await notificationsApi.removeExpoToken({ installationId: await readInstallationId(), token });
}

const DENIED_TEXT = 'إذن الإشعارات مرفوض من إعدادات الجهاز. افتح الإعدادات واسمح بالإشعارات لتطبيق دقة، ثم ارجع وفعّلها.';

/** User-facing (Arabic) message of a failed request: the API client's own message (server reply, network, timeout). */
function messageOf(error: unknown, fallback: string): string {
  return isApiClientError(error) && error.kind !== 'canceled' ? error.message : fallback;
}

export function PushNotificationsProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const inbox = useInbox();
  const signedIn = status === 'authenticated';
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [preference, setPreference] = useState<PushPreference | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<PushNotice>(null);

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

  // Granted by the system and not turned off in the app ("غلق الإشعارات"); undefined = still loading.
  const deviceOn = permission === 'granted' && preference !== undefined && preference !== 'disabled';
  const registering = deviceOn && status !== 'loading';

  useEffect(() => {
    // Remote push unavailable (Expo Go on Android, no EAS project id): no token, no listener. The
    // in-app inbox is independent and keeps working.
    if (!registering || pushUnavailableReason()) return;
    const sync = () =>
      registerToken().catch((error: unknown) => {
        // Never logs the token itself; retried on the next session change or launch.
        if (__DEV__) console.warn('[push] token registration failed:', (error as Error)?.message);
      });
    void sync();
    return onPushTokenChange(() => void sync());
  }, [registering, status]);

  /** "تفعيل الإشعارات" (a tap): permission (system dialog if still possible), account preference, token. */
  const enable = useCallback(async () => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await requestPermission();
      if (result !== 'granted') {
        // Refused now (dialog answered, or no dialog possible): the settings shortcut is shown.
        setPermission('denied');
        setNotice({ tone: 'error', text: DENIED_TEXT });
        return;
      }
      setPermission(result);
      // Account preference first: if it cannot be saved, the device is not reported as enabled.
      if (signedIn) await inbox.setPushPreference(true);
      await writePushPreference('enabled');
      setPreference('enabled');
      if (pushUnavailableReason()) {
        setNotice({ tone: 'info', text: 'تم حفظ الإعداد، لكن الإشعارات الخارجية غير متاحة في هذه النسخة من التطبيق.' });
        return;
      }
      // The device only receives push once the backend knows its token: report a failed
      // registration instead of claiming success (it is retried on the next launch / session change).
      try {
        await registerToken();
      } catch (error) {
        if (__DEV__) console.warn('[push] token registration failed:', (error as Error)?.message);
        setNotice({ tone: 'error', text: `تم السماح بالإشعارات، لكن تعذر ربط الجهاز بالخادم: ${messageOf(error, 'حاول مرة أخرى')}` });
        return;
      }
      setNotice({ tone: 'info', text: 'تم تفعيل الإشعارات' });
    } catch (error) {
      if (__DEV__) console.warn('[push] enable failed:', (error as Error)?.message);
      setNotice({ tone: 'error', text: messageOf(error, 'تعذر تفعيل الإشعارات، حاول مرة أخرى') });
    } finally {
      setBusy(false);
    }
  }, [signedIn, inbox]);

  const requestDuringOnboarding = useCallback(async () => {
    if (onboardingRequestStarted || pushUnavailableReason() === 'web') return;
    // Claimed before any await: the dialog is requested once per run.
    onboardingRequestStarted = true;
    const [current, alreadyRequested] = await Promise.all([readPermission(), readAutoRequestDone()]);
    setPermission(current);
    if (current !== 'undetermined' || alreadyRequested) return;
    const result = await requestPermission();
    setPermission(result);
    // Recorded once the request returned, whatever the answer (granted: the token is registered by
    // the effect above; a refusal may still report "can ask again" on Android 13+): never automatic again.
    await writeAutoRequestDone();
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    setNotice(null);
    try {
      if (signedIn) await inbox.setPushPreference(false);
      await unregisterToken().catch(() => undefined);
      await writePushPreference('disabled');
      setPreference('disabled');
      setNotice({ tone: 'info', text: 'تم غلق الإشعارات. هتفضل الإشعارات تظهر داخل التطبيق.' });
    } catch (error) {
      setNotice({ tone: 'error', text: messageOf(error, 'تعذر غلق الإشعارات، حاول مرة أخرى') });
    } finally {
      setBusy(false);
    }
  }, [signedIn, inbox]);

  const openSystemSettings = useCallback(() => {
    if (Platform.OS !== 'web') void Linking.openSettings().catch(() => undefined);
  }, []);

  const accountOff = signedIn && inbox.pushEnabled === false;
  const value = useMemo<PushContextValue>(
    () => ({
      permission,
      enabled: deviceOn && !accountOff,
      accountOff,
      unavailable: pushUnavailableReason() !== null,
      busy,
      notice,
      enable,
      requestDuringOnboarding,
      disable,
      openSystemSettings,
    }),
    [permission, deviceOn, accountOff, busy, notice, enable, requestDuringOnboarding, disable, openSystemSettings],
  );

  return <PushContext value={value}>{children}</PushContext>;
}

export function usePushNotifications(): PushContextValue {
  const value = use(PushContext);
  if (!value) throw new Error('usePushNotifications must be used inside <PushNotificationsProvider>');
  return value;
}

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  /**
   * Notifications really reach this device: OS permission granted, turned on here, and (signed in)
   * the account preference on. Never true when the OS denied the permission.
   */
  enabled: boolean;
  /** Signed in and push turned off for the account (possibly from the website). */
  accountOff: boolean;
  /** Push cannot work in this build (Expo Go, web, no EAS project id). */
  unavailable: boolean;
  busy: boolean;
  notice: PushNotice;
  enable: () => Promise<void>;
  /**
   * Home screen entry: shows the OS permission dialog when the permission is still undetermined
   * (at most once per app installation). Never prompts users who already allowed or denied it;
   * an already granted permission (e.g. Android 12 and older) goes straight to token registration.
   * Stable identity (never changes between renders).
   */
  requestOnHome: () => Promise<void>;
  disable: () => Promise<void>;
  /** Opens the app's page in the system settings (to allow notifications after a denial). */
  openSystemSettings: () => void;
};

const PushContext = createContext<PushContextValue | null>(null);

/**
 * In-memory guard: the automatic Home request starts at most once per app run, whatever the
 * re-renders / navigation transitions. The persistent flag (push-storage) limits the OS dialog
 * itself to once per installation; it is written once the system dialog has really been answered.
 */
let homeRequestStarted = false;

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

/**
 * Push notifications on mobile.
 *
 *  - Entering the Home screen requests the OS permission automatically, with the system dialog only
 *    (no in-app popup), while it is undetermined (once per installation); allowed / denied users are
 *    never asked again. "تفعيل الإشعارات" (notification panel, "حسابي") uses the same flow.
 *  - Signed in, the choice is also the account's preference on the server (shared with the
 *    website): "غلق الإشعارات" stops push on every device of the account; the in-app inbox keeps
 *    working. Guests only control this device.
 *  - With permission granted and the device turned on, the token is (re-)registered on every
 *    session change (moving it between the user and guest scopes) and whenever the OS rotates it.
 */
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

  const deviceOn = permission === 'granted' && preference === 'enabled';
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

  /**
   * Shared enable flow. `automatic`: started by the Home entry (not a tap); a denial is accepted
   * silently (no error notice). Resolves with the permission the system reported (null: failed).
   */
  const runEnable = useCallback(async (automatic: boolean): Promise<PushPermission | null> => {
    setBusy(true);
    setNotice(null);
    let outcome: PushPermission | null = null;
    try {
      const result = await requestPermission();
      outcome = result;
      setPermission(result);
      // Automatic request whose dialog could not be shown: nothing is recorded (asked next time).
      if (automatic && result === 'undetermined') return outcome;
      if (result !== 'granted') {
        if (automatic || preference === null) {
          await writePushPreference('dismissed');
          setPreference('dismissed');
        }
        if (!automatic) setNotice({ tone: 'error', text: DENIED_TEXT });
        return outcome;
      }
      // Account preference first: if it cannot be saved, the device is not reported as enabled.
      if (signedIn) await inbox.setPushPreference(true);
      await writePushPreference('enabled');
      setPreference('enabled');
      if (pushUnavailableReason()) {
        setNotice({ tone: 'info', text: 'تم حفظ الإعداد، لكن الإشعارات الخارجية غير متاحة في هذه النسخة من التطبيق.' });
        return outcome;
      }
      // The device only receives push once the backend knows its token: report a failed
      // registration instead of claiming success (it is retried on the next launch / session change).
      try {
        await registerToken();
      } catch (error) {
        if (__DEV__) console.warn('[push] token registration failed:', (error as Error)?.message);
        setNotice({ tone: 'error', text: `تم السماح بالإشعارات، لكن تعذر ربط الجهاز بالخادم: ${messageOf(error, 'حاول مرة أخرى')}` });
        return outcome;
      }
      // The automatic request stays quiet: the system dialog was the only thing the user saw.
      if (!automatic) setNotice({ tone: 'info', text: 'تم تفعيل الإشعارات' });
    } catch (error) {
      if (__DEV__) console.warn('[push] enable failed:', (error as Error)?.message);
      setNotice({ tone: 'error', text: messageOf(error, 'تعذر تفعيل الإشعارات، حاول مرة أخرى') });
    } finally {
      setBusy(false);
    }
    return outcome;
  }, [preference, signedIn, inbox]);

  const enable = useCallback(async () => {
    await runEnable(false);
  }, [runEnable]);

  // Latest enable flow for the automatic request, whose identity must stay stable: a changing
  // callback restarted Home's short delay on every inbox / session update after login.
  const runEnableRef = useRef(runEnable);
  useEffect(() => {
    runEnableRef.current = runEnable;
  }, [runEnable]);

  const requestOnHome = useCallback(async () => {
    if (homeRequestStarted || pushUnavailableReason() === 'web') return;
    // Claimed before any await: the dialog is requested once per run.
    homeRequestStarted = true;
    // Read the OS and stored state directly (the provider's own state may still be loading).
    const [current, stored, alreadyRequested] = await Promise.all([readPermission(), readPushPreference(), readAutoRequestDone()]);
    setPermission(current);
    setPreference(stored);
    // A choice made on this installation: 'enabled' keeps registering its token through the session
    // effect above, 'disabled' was turned off by the user. A permission the system already refused
    // is never asked again ("فتح إعدادات الجهاز" in the notification settings).
    // 'dismissed' alone (the former in-app sheet's "ليس الآن") never blocks the system dialog.
    if (stored === 'enabled' || stored === 'disabled' || current === 'denied') return;
    if (current === 'undetermined') {
      // Once per installation: an Android 13+ denial still reports "can ask again".
      if (alreadyRequested) return;
      const result = await runEnableRef.current(true);
      // Recorded once the system dialog was answered; a dialog that could not be shown is retried.
      if (result === 'granted' || result === 'denied') await writeAutoRequestDone();
      return;
    }
    // Already granted (Android 12 and older, or allowed in the system settings): no dialog, the
    // device is turned on and its token registered.
    await runEnableRef.current(true);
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
      requestOnHome,
      disable,
      openSystemSettings,
    }),
    [permission, deviceOn, accountOff, busy, notice, enable, requestOnHome, disable, openSystemSettings],
  );

  return <PushContext value={value}>{children}</PushContext>;
}

export function usePushNotifications(): PushContextValue {
  const value = use(PushContext);
  if (!value) throw new Error('usePushNotifications must be used inside <PushNotificationsProvider>');
  return value;
}

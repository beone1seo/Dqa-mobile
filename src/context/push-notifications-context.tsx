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
  /** True when the intro should be offered: in the app, never answered, OS prompt still possible. */
  shouldPrompt: boolean;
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
   */
  requestOnHome: () => Promise<void>;
  disable: () => Promise<void>;
  dismiss: () => void;
  /** Opens the app's page in the system settings (to allow notifications after a denial). */
  openSystemSettings: () => void;
};

const PushContext = createContext<PushContextValue | null>(null);

/**
 * In-memory guard: the automatic Home request starts at most once per app run, whatever the
 * re-renders / navigation transitions. The persistent flag (push-storage) limits the OS dialog
 * itself to once per installation.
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
 *  - Entering the Home screen requests the OS permission automatically while it is undetermined
 *    (once per installation); allowed / denied users are never asked again. The intro sheet and the
 *    notification panel's "تفعيل الإشعارات" use the same flow.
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
  /** The automatic Home request has started (the intro sheet then stays hidden). */
  const [homeRequested, setHomeRequested] = useState(homeRequestStarted);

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

  const inApp = status === 'guest' || signedIn;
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
   * Shared enable flow. `automatic`: started by the Home entry (not a tap), where the stored
   * preference is known to be unanswered and a denial is accepted silently (no error notice).
   */
  const runEnable = useCallback(async (automatic: boolean) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await requestPermission();
      setPermission(result);
      if (result !== 'granted') {
        if (automatic || preference === null) {
          await writePushPreference('dismissed');
          setPreference('dismissed');
        }
        if (!automatic) setNotice({ tone: 'error', text: DENIED_TEXT });
        return;
      }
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
  }, [preference, signedIn, inbox]);

  const enable = useCallback(() => runEnable(false), [runEnable]);

  const requestOnHome = useCallback(async () => {
    if (homeRequestStarted || busy || pushUnavailableReason() === 'web') return;
    // Claimed before any await: the intro sheet stays hidden and the dialog is requested once.
    homeRequestStarted = true;
    setHomeRequested(true);
    // Read the OS and stored state directly (the provider's own state may still be loading).
    const [current, stored, alreadyRequested] = await Promise.all([readPermission(), readPushPreference(), readAutoRequestDone()]);
    setPermission(current);
    setPreference(stored);
    // Already answered on this installation (enabled / turned off / "not now"): nothing to ask.
    // 'enabled' keeps registering its token through the session effect above.
    if (stored !== null || current === 'denied') return;
    if (current === 'undetermined') {
      // Once per installation: an Android 13+ denial still reports "can ask again".
      if (alreadyRequested) return;
      await writeAutoRequestDone();
    }
    // Undetermined: shows the OS dialog. Already granted (Android 12 and older, or allowed
    // earlier): no dialog, the device is turned on and its token registered.
    await runEnable(true);
  }, [busy, runEnable]);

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

  const dismiss = useCallback(() => {
    void writePushPreference('dismissed');
    setPreference('dismissed');
  }, []);

  const openSystemSettings = useCallback(() => {
    if (Platform.OS !== 'web') void Linking.openSettings().catch(() => undefined);
  }, []);

  const accountOff = signedIn && inbox.pushEnabled === false;
  const value = useMemo<PushContextValue>(
    () => ({
      permission,
      shouldPrompt: inApp && !homeRequested && pushUnavailableReason() !== 'web' && permission === 'undetermined' && preference === null,
      enabled: deviceOn && !accountOff,
      accountOff,
      unavailable: pushUnavailableReason() !== null,
      busy,
      notice,
      enable,
      requestOnHome,
      disable,
      dismiss,
      openSystemSettings,
    }),
    [permission, inApp, homeRequested, preference, deviceOn, accountOff, busy, notice, enable, requestOnHome, disable, dismiss, openSystemSettings],
  );

  return <PushContext value={value}>{children}</PushContext>;
}

export function usePushNotifications(): PushContextValue {
  const value = use(PushContext);
  if (!value) throw new Error('usePushNotifications must be used inside <PushNotificationsProvider>');
  return value;
}

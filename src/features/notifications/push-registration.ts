import Constants from 'expo-constants';
import {
  addPushTokenListener,
  AndroidImportance,
  AndroidNotificationVisibility,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { IS_EXPO_GO } from '@/utils/runtime';

/**
 * Native push plumbing (Expo push service, relayed to FCM / APNs).
 *
 * Remote push needs a development or production build with push credentials and an EAS project
 * id: it is not available in Expo Go on Android (SDK 53+). In those cases `pushUnavailableReason`
 * explains why and no token is requested; tokens are never invented.
 */

export type PushPermission = 'granted' | 'denied' | 'undetermined';
export type PushUnavailableReason = 'expo-go' | 'missing-project-id' | 'web';

export const PUSH_PLATFORM = Platform.OS === 'ios' ? 'ios' : 'android';

const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

export function pushUnavailableReason(): PushUnavailableReason | null {
  if (Platform.OS === 'android' && IS_EXPO_GO) return 'expo-go';
  if (!projectId) return 'missing-project-id';
  return null;
}

// While the app is open, a notification of the inbox is shown by the app itself for 5 seconds
// (NotificationToast), so the system banner is kept for anything else; both stay in the tray.
setNotificationHandler({
  handleNotification: async ({ request }) => ({
    shouldShowBanner: !request.content.data?.notificationId,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function toPermission(status: NotificationPermissionsStatus): PushPermission {
  if (status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  if (status.status === 'undetermined' && status.canAskAgain) return 'undetermined';
  return 'denied';
}

/**
 * The app's own Android channel can only be created in a development / release build on Android 8+
 * (API 26, where channels exist). Expo Go manages its own channels: creating ours there fails
 * natively (NullPointerException), so it is not attempted.
 */
function channelSupported(): boolean {
  return Platform.OS === 'android' && !IS_EXPO_GO && Number(Platform.Version) >= 26;
}

/**
 * The app's Android channel. Every push of the backend is sent on "default" (notification.sender.ts).
 * High importance: the notification drops down as a banner (heads-up) with sound and vibration, as
 * Android shows messaging apps. Android lets an app change a channel's name and description later,
 * never raise its importance: a device that created "default" with an older build keeps its
 * importance until the app is reinstalled (or changed by the user in the system settings).
 */
const CHANNEL_ID = 'default';
const CHANNEL = {
  name: 'إشعارات دقة',
  description: 'تحديثات طلباتك ومستنداتك ورسائل فريق دقة',
  importance: AndroidImportance.HIGH,
  lightColor: '#F05A22',
  vibrationPattern: [0, 250, 200, 250],
  enableVibrate: true,
  showBadge: true,
  lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
  sound: 'default',
} as const;

/** Shared in-flight / successful setup; cleared on failure so a later call retries. */
let channelSetup: Promise<boolean> | null = null;

/**
 * Creates the "default" notification channel once. Android 13+ shows the permission prompt and
 * issues tokens only once a channel exists (apps targeting SDK < 33). Resolves `true` only when the
 * channel really exists; a failure is reported (dev log) and resolves `false`, never throws, and
 * never blocks the permission request itself (which still works when targeting SDK 33+).
 */
export function ensureChannel(): Promise<boolean> {
  if (!channelSupported()) return Promise.resolve(false);
  channelSetup ??= setNotificationChannelAsync(CHANNEL_ID, { ...CHANNEL, vibrationPattern: [...CHANNEL.vibrationPattern] }).then(
    (channel) => {
      if (!channel) throw new Error('the channel was not created');
      return true;
    },
  ).catch((error: unknown) => {
    channelSetup = null;
    if (__DEV__) console.warn('[push] notification channel setup failed:', (error as Error)?.message);
    return false;
  });
  return channelSetup;
}

export async function readPermission(): Promise<PushPermission> {
  try {
    return toPermission(await getPermissionsAsync());
  } catch {
    return 'denied';
  }
}

/**
 * Shows the native OS permission dialog (Android 13+ / iOS) while it is undetermined; resolves at
 * once with the current state when already granted (Android 12 and older) or denied.
 */
export async function requestPermission(): Promise<PushPermission> {
  await ensureChannel();
  try {
    return toPermission(await requestPermissionsAsync());
  } catch (error) {
    // e.g. a second request while the system dialog from the automatic Home request is still
    // open: report the real current state instead of failing the whole "تفعيل" action.
    if (__DEV__) console.warn('[push] permission request failed:', (error as Error)?.message);
    return readPermission();
  }
}

/** Expo push token of this device, or null when push is not available in this build. */
export async function getPushToken(): Promise<string | null> {
  if (pushUnavailableReason()) return null;
  await ensureChannel();
  const { data } = await getExpoPushTokenAsync({ projectId });
  return data;
}

/**
 * Called when the OS rotates the device's push token. Where remote push is unavailable (Expo Go on
 * Android, where addPushTokenListener throws; no EAS project id; web) nothing is subscribed.
 */
export function onPushTokenChange(listener: () => void): () => void {
  if (pushUnavailableReason()) return () => undefined;
  try {
    const subscription = addPushTokenListener(() => listener());
    return () => subscription.remove();
  } catch (error) {
    // Safety net: a client without remote push must never crash the provider's effect.
    if (__DEV__) console.warn('[push] token listener unavailable:', (error as Error)?.message);
    return () => undefined;
  }
}

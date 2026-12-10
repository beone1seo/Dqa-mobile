import Constants, { ExecutionEnvironment } from 'expo-constants';
import {
  addPushTokenListener,
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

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
  if (Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return 'expo-go';
  if (!projectId) return 'missing-project-id';
  return null;
}

// Notifications that arrive while the app is open are still shown as a banner.
setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

function toPermission(status: NotificationPermissionsStatus): PushPermission {
  if (status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  if (status.status === 'undetermined' && status.canAskAgain) return 'undetermined';
  return 'denied';
}

/**
 * Android 13+ shows the permission prompt and issues tokens only once a channel exists. A failure
 * here must not block the permission request itself (the request then still works on targetSdk 33+).
 */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await setNotificationChannelAsync('default', { name: 'DQA', importance: AndroidImportance.DEFAULT });
  } catch (error) {
    if (__DEV__) console.warn('[push] notification channel setup failed:', (error as Error)?.message);
  }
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

/** Called when the OS rotates the device's push token. */
export function onPushTokenChange(listener: () => void): () => void {
  const subscription = addPushTokenListener(() => listener());
  return () => subscription.remove();
}

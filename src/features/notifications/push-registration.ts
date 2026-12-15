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
  return status.canAskAgain ? 'undetermined' : 'denied';
}

function channelSupported(): boolean {
  return Platform.OS === 'android' && !IS_EXPO_GO && Number(Platform.Version) >= 26;
}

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

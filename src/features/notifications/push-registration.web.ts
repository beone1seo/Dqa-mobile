/**
 * Expo web build: native push is not used here (the DQA website has its own Web Push flow), so
 * the intro is never shown and nothing is registered.
 */
export type PushPermission = 'granted' | 'denied' | 'undetermined';
export type PushUnavailableReason = 'expo-go' | 'missing-project-id' | 'web';

export const PUSH_PLATFORM = 'android' as 'ios' | 'android';

export const pushUnavailableReason = (): PushUnavailableReason | null => 'web';
export const readPermission = async (): Promise<PushPermission> => 'denied';
export const requestPermission = async (): Promise<PushPermission> => 'denied';
export const getPushToken = async (): Promise<string | null> => null;
export const onPushTokenChange = (_listener: () => void): (() => void) => () => {};

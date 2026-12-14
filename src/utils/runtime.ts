import { isRunningInExpoGo } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * True inside the Expo Go client (store client), false in development builds and release builds.
 * Expo Go lacks some native features: remote push on Android (SDK 53+), app-defined notification
 * channels, splash-screen animation options. Check this before calling them.
 *
 * `isRunningInExpoGo()` is the SDK's own check (the Expo Go native module is present), the same one
 * expo-notifications uses to refuse push in Expo Go. `Constants.executionEnvironment` alone no
 * longer reports `storeClient` inside Expo Go on recent SDKs, so it is only a fallback here.
 */
export const IS_EXPO_GO = isRunningInExpoGo() || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

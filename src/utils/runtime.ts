import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * True inside the Expo Go client (store client), false in development builds and release builds.
 * Expo Go lacks some native features: remote push on Android (SDK 53+), app-defined notification
 * channels, splash-screen animation options. Check this before calling them.
 */
export const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

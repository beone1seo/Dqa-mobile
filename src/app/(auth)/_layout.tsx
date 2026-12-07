import { Stack } from 'expo-router';

/** Authentication flow (shown after onboarding while signed out). Login is the entry screen. */
export const unstable_settings = { anchor: 'login' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }} />;
}

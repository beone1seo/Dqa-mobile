import { Stack } from 'expo-router';

/**
 * Legal documents (Terms of Use, Privacy Policy). Registered in the root stack outside the auth /
 * app guards, so they open over any screen, signed in or out; back (header button or Android back)
 * returns to that screen with its state, e.g. a registration form in progress, intact.
 */
export default function LegalLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }} />;
}

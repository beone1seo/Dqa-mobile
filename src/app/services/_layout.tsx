import { Stack } from 'expo-router';

/** Services catalogue: all services -> service (sub-services) -> sub-service, plus the health check entry. */
export default function ServicesLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_left' }} />;
}

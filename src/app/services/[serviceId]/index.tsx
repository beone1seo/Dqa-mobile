import { useLocalSearchParams } from 'expo-router';

import { ServiceNodeScreen } from '@/features/services/components/service-node-screen';

/** Sub-services of one service (reference 17), opened from Home's service cards. Content from the backend catalogue. */
export default function ServiceScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  return <ServiceNodeScreen serviceId={String(serviceId)} path={[]} />;
}

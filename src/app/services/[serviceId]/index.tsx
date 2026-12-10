import { useLocalSearchParams } from 'expo-router';

import { ServiceNodeScreen } from '@/features/services/components/service-node-screen';

/**
 * Sub-services of one service (reference 17), opened from Home's service cards. Content from the
 * backend catalogue. `id` (optional): the service's stable id (notification links), used when the
 * slug in the address is no longer current.
 */
export default function ServiceScreen() {
  const { serviceId, id } = useLocalSearchParams<{ serviceId: string; id?: string }>();
  return <ServiceNodeScreen serviceId={String(serviceId)} path={[]} stableId={typeof id === 'string' ? id : undefined} />;
}

import { useLocalSearchParams } from 'expo-router';

import { ServiceNodeScreen } from '@/features/services/components/service-node-screen';

/**
 * A sub-service at any depth, addressed by its slug path under the service. A sub-service with
 * its own sub-services lists them like reference 17; the others show the sub-service and the way
 * to book it. Content from the backend catalogue. `id` (optional): the node's stable id
 * (notification links), used when the slug path is no longer current.
 */
export default function SubServiceScreen() {
  const params = useLocalSearchParams<{ serviceId: string; path: string | string[]; id?: string }>();
  const path = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  return <ServiceNodeScreen serviceId={String(params.serviceId)} path={path} stableId={typeof params.id === 'string' ? params.id : undefined} />;
}

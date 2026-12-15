import { useLocalSearchParams } from 'expo-router';

import { ServiceNodeScreen } from '@/features/services/components/service-node-screen';

export default function SubServiceScreen() {
  const params = useLocalSearchParams<{ serviceId: string; path: string | string[]; id?: string }>();
  const path = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  return <ServiceNodeScreen serviceId={String(params.serviceId)} path={path} stableId={typeof params.id === 'string' ? params.id : undefined} />;
}

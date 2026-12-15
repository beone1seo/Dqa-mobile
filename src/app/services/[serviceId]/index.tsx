import { useLocalSearchParams } from 'expo-router';

import { ServiceNodeScreen } from '@/features/services/components/service-node-screen';

export default function ServiceScreen() {
  const { serviceId, id } = useLocalSearchParams<{ serviceId: string; id?: string }>();
  return <ServiceNodeScreen serviceId={String(serviceId)} path={[]} stableId={typeof id === 'string' ? id : undefined} />;
}

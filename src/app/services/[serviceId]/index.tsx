import { useLocalSearchParams } from 'expo-router';

import { ServiceHero } from '@/features/services/components/service-hero';
import { ServiceNotFound, ServicesScreen } from '@/features/services/components/services-screen';
import { SubServicesList } from '@/features/services/components/sub-services-list';
import { servicesNav } from '@/features/services/navigation';
import { getService, SUB_SERVICES_INTRO } from '@/features/services/service-catalog';

/** Sub-services of one service (reference 17), opened from Home's service cards. */
export default function ServiceScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const service = getService(String(serviceId));
  if (!service) return <ServiceNotFound />;

  return (
    <ServicesScreen title="الخدمات الفرعية">
      <ServiceHero badge={service.category} badgeIcon={service.icon} title={service.title} text={SUB_SERVICES_INTRO} />
      <SubServicesList items={service.subServices} onOpen={(item) => servicesNav.openSubService(service.id, [item.id])} />
    </ServicesScreen>
  );
}

import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { SearchInput } from '@/components/ui/search-input';
import { spacing } from '@/design-system';
import { ServiceAccordionCard } from '@/features/services/components/service-accordion-card';
import { ServicesScreen } from '@/features/services/components/services-screen';
import { servicesNav } from '@/features/services/navigation';
import { filterServices } from '@/features/services/search';
import { SERVICE_CATALOG, type Service, type SubService } from '@/features/services/service-catalog';

/**
 * "جميع الخدمات" (references 12 collapsed, 13 expanded): searchable list of every DQA service.
 * The + of a card shows its sub-services inline (one card open at a time); each sub-service opens
 * its own screen.
 */
export default function AllServicesScreen() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const services = useMemo(() => filterServices(SERVICE_CATALOG, deferredQuery), [deferredQuery]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = useCallback((serviceId: string) => setExpandedId((current) => (current === serviceId ? null : serviceId)), []);
  const openSubService = useCallback((service: Service, item: SubService) => servicesNav.openSubService(service.id, [item.id]), []);

  const anyExpanded = services.some((service) => service.id === expandedId);

  return (
    <ServicesScreen>
      <SearchInput value={query} onChangeText={setQuery} placeholder="ابحث عن خدمة..." accessibilityLabel="ابحث عن خدمة" />
      <View style={styles.heading}>
        <AppText variant="tagline" accessibilityRole="header" style={styles.title}>
          جميع الخدمات
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {anyExpanded ? 'اضغط على + لعرض الخدمات الفرعية مباشرة.' : 'اكتشف خدمات دقة واختر الخدمة المناسبة ليك.'}
        </AppText>
      </View>
      {services.length === 0 ? (
        <AppText variant="body" color="textSecondary" align="center" style={styles.empty}>
          لا توجد خدمات مطابقة لبحثك.
        </AppText>
      ) : (
        <View style={styles.list}>
          {services.map((service) => (
            <ServiceAccordionCard
              key={service.id}
              service={service}
              expanded={service.id === expandedId}
              onToggle={toggle}
              onOpenSubService={openSubService}
            />
          ))}
        </View>
      )}
    </ServicesScreen>
  );
}

const styles = StyleSheet.create({
  heading: { alignItems: 'flex-start', gap: 2 },
  title: { fontSize: 21, lineHeight: 32 },
  list: { gap: spacing.sm },
  empty: { paddingVertical: spacing.lg },
});

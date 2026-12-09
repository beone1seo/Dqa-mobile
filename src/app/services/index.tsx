import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { SearchInput } from '@/components/ui/search-input';
import { spacing } from '@/design-system';
import { ServiceAccordionCard } from '@/features/services/components/service-accordion-card';
import { CatalogEmpty, CatalogError, CatalogLoading, ServicesScreen } from '@/features/services/components/services-screen';
import { useServiceTree } from '@/features/services/catalog-store';
import { servicesNav } from '@/features/services/navigation';
import { filterServices } from '@/features/services/search';
import type { Service, SubService } from '@/features/services/service-catalog';

/**
 * "جميع الخدمات" (references 12 collapsed, 13 expanded): searchable list of every DQA service,
 * from the backend catalogue (managed in the Admin Dashboard).
 * The + of a card shows its sub-services inline (one card open at a time); each sub-service opens
 * its own screen.
 */
export default function AllServicesScreen() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const tree = useServiceTree();
  const services = useMemo(() => filterServices(tree.data ?? [], deferredQuery), [tree.data, deferredQuery]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = useCallback((serviceId: string) => setExpandedId((current) => (current === serviceId ? null : serviceId)), []);
  const openSubService = useCallback((service: Service, item: SubService) => servicesNav.openSubService(service.slug, [item.slug]), []);
  const openService = useCallback((service: Service) => servicesNav.openService(service.slug), []);

  const anyExpanded = services.some((service) => service.slug === expandedId);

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
      {tree.status === 'loading' && !tree.data ? (
        <CatalogLoading />
      ) : tree.status === 'error' && !tree.data ? (
        <CatalogError message={tree.error} onRetry={tree.retry} />
      ) : (tree.data ?? []).length === 0 ? (
        <CatalogEmpty title="لا توجد خدمات حالياً" text="سيتم إضافة خدمات دقة قريباً." />
      ) : services.length === 0 ? (
        <AppText variant="body" color="textSecondary" align="center" style={styles.empty}>
          لا توجد خدمات مطابقة لبحثك.
        </AppText>
      ) : (
        <View style={styles.list}>
          {services.map((service) => (
            <ServiceAccordionCard
              key={service.slug}
              service={service}
              expanded={service.slug === expandedId}
              onToggle={toggle}
              onOpenSubService={openSubService}
              onOpenService={openService}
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

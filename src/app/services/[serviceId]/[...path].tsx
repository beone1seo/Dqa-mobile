import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { colors, radius, spacing } from '@/design-system';
import { ServiceHero } from '@/features/services/components/service-hero';
import { ServiceNotFound, ServicesScreen } from '@/features/services/components/services-screen';
import { SubServicesList } from '@/features/services/components/sub-services-list';
import { servicesNav } from '@/features/services/navigation';
import { getService, getSubService } from '@/features/services/service-catalog';

/**
 * A sub-service, addressed by its id path under the service. A sub-service with its own
 * sub-services (e.g. the registers and licences after formation) lists them like reference 17;
 * the others show the sub-service and the way to book it. Their questions are a later step.
 */
export default function SubServiceScreen() {
  const params = useLocalSearchParams<{ serviceId: string; path: string | string[] }>();
  const path = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const service = getService(String(params.serviceId));
  const node = service ? getSubService(service, path) : undefined;
  if (!service || !node) return <ServiceNotFound />;

  if (node.children?.length) {
    return (
      <ServicesScreen title="الخدمات الفرعية">
        <ServiceHero badge={service.category} badgeIcon={service.icon} title={node.title} text={node.description} />
        <SubServicesList items={node.children} onOpen={(item) => servicesNav.openSubService(service.id, [...path, item.id])} />
      </ServicesScreen>
    );
  }

  return (
    <ServicesScreen title={service.title}>
      <ServiceHero badge={service.category} badgeIcon={node.icon} title={node.title} text={node.description} />
      <View style={styles.note}>
        <Icon name="info" size={18} color="accent" />
        <AppText variant="caption" color="textSecondary" style={styles.noteText}>
          الأسئلة الخاصة بهذه الخدمة لتحديد وضع شركتك بدقة قيد التجهيز وستتوفر قريباً. يمكنك التواصل مع مكتب دقة الآن.
        </AppText>
      </View>
      <Button label={service.bookingAction} variant="accent" icon="headset_mic" onPress={servicesNav.contactOffice} />
    </ServicesScreen>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceMuted,
  },
  noteText: { flex: 1, lineHeight: 19 },
});

import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonText } from '@/components/ui/skeleton';
import { colors, palette, radius, spacing } from '@/design-system';

import type { Service, SubService } from '../service-catalog';
import { ServiceVisual, usesServiceImage } from './service-visual';
import { SubServiceCard } from './sub-service-card';

type ServiceAccordionCardProps = {
  service: Service;
  expanded: boolean;
  onToggle: (serviceId: string) => void;
  onOpenSubService: (service: Service, item: SubService) => void;
  /** Opens the service itself (used when it has no sub-services). */
  onOpenService: (service: Service) => void;
};

/**
 * Service card of "جميع الخدمات" (references 12, 13): category, title and description with a +
 * toggle. Expanded, the card turns orange and lists the service's sub-services inline.
 */
export const ServiceAccordionCard = memo(function ServiceAccordionCard({
  service,
  expanded,
  onToggle,
  onOpenSubService,
  onOpenService,
}: ServiceAccordionCardProps) {
  return (
    <View style={[styles.card, expanded && styles.cardExpanded]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={service.title}
        accessibilityHint={expanded ? 'إخفاء الخدمات الفرعية' : 'عرض الخدمات الفرعية'}
        accessibilityState={{ expanded }}
        onPress={() => onToggle(service.slug)}
        style={({ pressed }) => [styles.header, pressed && styles.headerPressed]}>
        <View style={[styles.iconWrap, expanded && styles.iconWrapExpanded, usesServiceImage(service) && styles.imageWrap]}>
          <ServiceVisual node={service} size={20} color={expanded ? 'onAccent' : 'accent'} />
        </View>
        <View style={styles.copy}>
          {!!service.category && (
            <AppText variant="caption" color="accentStrong" style={styles.category}>
              {service.category}
            </AppText>
          )}
          <AppText variant="captionStrong" style={styles.title}>
            {service.title}
          </AppText>
          {!!service.subtitle && (
            <AppText variant="caption" color="textSecondary" style={styles.subtitle}>
              {service.subtitle}
            </AppText>
          )}
          {!!service.description && (
            <AppText variant="caption" color="textSecondary" style={styles.text}>
              {service.description}
            </AppText>
          )}
        </View>
        <View style={[styles.toggle, expanded && styles.toggleExpanded]}>
          <Icon name={expanded ? 'remove' : 'add'} size={18} color={expanded ? 'onAccent' : 'textPrimary'} />
        </View>
      </Pressable>

      {expanded && (
        <View style={styles.panel}>
          {service.children.length === 0 ? (
            <SubServiceCard item={service} variant="compact" onPress={() => onOpenService(service)} />
          ) : (
            <AppText variant="captionStrong" style={styles.panelHeading}>
              {service.subServicesHeading || 'الخدمات الفرعية:'}
            </AppText>
          )}
          {service.children.map((item) => (
            <SubServiceCard key={item.slug} item={item} variant="compact" onPress={(sub) => onOpenSubService(service, sub)} />
          ))}
        </View>
      )}
    </View>
  );
});

/** Collapsed card placeholder (same frame, icon, copy lines and toggle) while the catalogue loads. */
export function ServiceAccordionCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Skeleton width={40} height={40} radius={20} style={styles.iconSkeleton} />
        <View style={styles.copy}>
          <SkeletonText lineHeight={17} width="30%" />
          <SkeletonText lineHeight={22} width="70%" />
          <SkeletonText lineHeight={19} lines={2} lastLineWidth="55%" />
        </View>
        <Skeleton width={34} height={34} radius={17} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: radius.lg + 2,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  cardExpanded: { borderWidth: 1.5, borderColor: palette.orange500 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  headerPressed: { backgroundColor: colors.surfaceMuted },
  iconWrap: {
    alignSelf: 'flex-start',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(240, 90, 34, 0.1)',
  },
  iconWrapExpanded: { borderRadius: radius.md, backgroundColor: palette.orange500 },
  iconSkeleton: { alignSelf: 'flex-start' },
  imageWrap: { overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  subtitle: { fontWeight: '600', lineHeight: 18 },
  copy: { flex: 1, alignItems: 'flex-start', gap: 1 },
  category: { fontSize: 11.5, lineHeight: 17 },
  title: { fontSize: 14, lineHeight: 22 },
  text: { lineHeight: 19 },
  toggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  toggleExpanded: { backgroundColor: palette.orange500, borderColor: palette.orange500 },
  panel: {
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(240, 90, 34, 0.15)',
    backgroundColor: 'rgba(240, 90, 34, 0.04)',
  },
  panelHeading: { fontSize: 12, alignSelf: 'flex-start', marginBottom: 2 },
});

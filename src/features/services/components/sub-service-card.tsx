import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { IndicativePrice } from '@/components/ui/indicative-price';
import { Skeleton, SkeletonText } from '@/components/ui/skeleton';
import { colors, radius, spacing } from '@/design-system';

import type { SubService } from '../service-catalog';
import { ServiceVisual, usesServiceImage } from './service-visual';

type SubServiceCardProps = {
  item: SubService;
  onPress: (item: SubService) => void;
  /** `full` = card with description (reference 17); `compact` = title-only row under an expanded service (reference 13). */
  variant?: 'full' | 'compact';
};

/** One sub-service: icon on the start side, copy, forward arrow on the end side. */
export const SubServiceCard = memo(function SubServiceCard({ item, onPress, variant = 'full' }: SubServiceCardProps) {
  const compact = variant === 'compact';
  const title = compact ? item.listTitle || item.title : item.title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={item.children.length ? 'يعرض الخدمات الفرعية' : undefined}
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}>
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact, usesServiceImage(item) && styles.imageWrap]}>
        <ServiceVisual node={item} size={compact ? 17 : 21} />
      </View>
      <View style={styles.copy}>
        <AppText variant={compact ? 'caption' : 'captionStrong'} style={compact ? styles.compactTitle : styles.title}>
          {title}
        </AppText>
        {!compact && !!item.subtitle && (
          <AppText variant="caption" color="accentStrong" style={styles.subtitle}>
            {item.subtitle}
          </AppText>
        )}
        {!compact && !!item.description && (
          <AppText variant="caption" color="textSecondary" style={styles.text}>
            {item.description}
          </AppText>
        )}
        {/* "السعر الاسترشادي": only when the backend resolved a real price for this sub-service. */}
        <IndicativePrice price={item.indicativePrice} />
      </View>
      <Icon name="arrow_back" size={16} color="textPrimary" direction="ltr" />
    </Pressable>
  );
});

/** `full` sub-service card placeholder (same frame, icon, title / subtitle / description lines). */
export function SubServiceCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={42} height={42} radius={radius.md} />
      <View style={styles.copy}>
        <SkeletonText lineHeight={21} width="65%" />
        <SkeletonText lineHeight={18} width="40%" />
        <SkeletonText lineHeight={19} lines={2} lastLineWidth="50%" />
      </View>
      <Skeleton width={16} height={16} radius={8} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  compact: { paddingVertical: spacing.sm, borderRadius: radius.md },
  pressed: { backgroundColor: colors.surfaceMuted, borderColor: colors.fieldBorderFocus },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(240, 90, 34, 0.1)',
  },
  iconWrapCompact: { width: 32, height: 32, borderRadius: radius.sm },
  imageWrap: { overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  copy: { flex: 1, alignItems: 'flex-start', gap: 2 },
  title: { fontSize: 13.5, lineHeight: 21 },
  compactTitle: { color: colors.textPrimary, lineHeight: 19 },
  subtitle: { fontSize: 12, lineHeight: 18 },
  text: { lineHeight: 19 },
});

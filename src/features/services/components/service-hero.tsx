import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonText } from '@/components/ui/skeleton';
import { colors, palette, radius, spacing, type IconName } from '@/design-system';

type ServiceHeroProps = {
  /** Service category ("خدمات قانونية"), shown in the orange badge. */
  badge: string;
  badgeIcon: IconName;
  title: string;
  /** Optional short line under the title (from the backend). */
  subtitle?: string;
  text: string;
};

/** Navy hero of the sub-services screen (reference 17). */
export const ServiceHero = memo(function ServiceHero({ badge, badgeIcon, title, subtitle, text }: ServiceHeroProps) {
  return (
    <View style={styles.card}>
      <View style={styles.glow} pointerEvents="none" />
      <View style={styles.badge}>
        <Icon name={badgeIcon} size={13} color="textPrimary" />
        <AppText variant="captionStrong" color="textPrimary" style={styles.badgeText}>
          {badge}
        </AppText>
      </View>
      <AppText variant="tagline" color="textInverse" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {!!subtitle && (
        <AppText variant="captionStrong" color="textInverse" style={styles.text}>
          {subtitle}
        </AppText>
      )}
      {!!text && (
        <AppText variant="caption" color="textInverseMuted" style={styles.text}>
          {text}
        </AppText>
      )}
    </View>
  );
});

/**
 * Hero placeholder on the real navy card: badge, title and text lines. Must be rendered inside an
 * `inverse` <SkeletonGroup> so its blocks are drawn light on navy.
 */
export function ServiceHeroSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.glow} pointerEvents="none" />
      <Skeleton width={96} height={22} radius={radius.pill} />
      <SkeletonText lineHeight={34} width="70%" />
      <SkeletonText lineHeight={20} lines={2} lastLineWidth="45%" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md + 2,
    gap: spacing.xs,
    alignItems: 'flex-start',
    backgroundColor: colors.primaryStrong,
    boxShadow: '0 12px 24px rgba(8, 26, 51, 0.18)',
  },
  glow: {
    position: 'absolute',
    top: -50,
    left: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: palette.orange400,
  },
  badgeText: { fontSize: 11.5 },
  title: { fontSize: 22, lineHeight: 34 },
  text: { lineHeight: 20 },
});

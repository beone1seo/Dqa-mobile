import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, palette, radius, spacing } from '@/design-system';

const ILLUSTRATION = require('@/assets/images/home/home-health-check.jpg');

type HealthCheckIntroProps = { badge: string; title: string; text: string };

/** Navy intro card of the health check (reference 14): badge, title, text, illustration on the end side. */
export const HealthCheckIntro = memo(function HealthCheckIntro({ badge, title, text }: HealthCheckIntroProps) {
  return (
    <View style={styles.card}>
      <View style={styles.copy}>
        <View style={styles.badge}>
          <Icon name="timer" size={12} color="textPrimary" />
          <AppText variant="captionStrong" color="textPrimary" style={styles.badgeText}>
            {badge}
          </AppText>
        </View>
        <AppText variant="captionStrong" color="textInverse" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="caption" color="textInverseMuted" style={styles.text}>
          {text}
        </AppText>
      </View>
      <View style={styles.art}>
        <Image source={ILLUSTRATION} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.primaryStrong,
    boxShadow: '0 10px 20px rgba(8, 26, 51, 0.16)',
  },
  copy: { flex: 1, alignItems: 'flex-start', gap: 4 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: palette.orange400,
  },
  badgeText: { fontSize: 11, lineHeight: 16 },
  title: { fontSize: 15, lineHeight: 23 },
  text: { fontSize: 11.5, lineHeight: 18 },
  art: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(242, 140, 40, 0.45)',
  },
});

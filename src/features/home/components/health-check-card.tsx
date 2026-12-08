import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, palette, radius, spacing } from '@/design-system';

import { HEALTH_CHECK } from '../home-content';

const ILLUSTRATION = require('@/assets/images/home/home-health-check.jpg');

/** Navy hero card "الفحص الصحي السريع للشركة" with its orange call to action. */
export const HealthCheckCard = memo(function HealthCheckCard({ onStart }: { onStart: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.glow} pointerEvents="none" />
      <View style={styles.row}>
        <View style={styles.copy}>
          <View style={styles.badge}>
            <Icon name="timer" size={14} color="textPrimary" />
            <AppText variant="captionStrong" color="textPrimary">
              {HEALTH_CHECK.badge}
            </AppText>
          </View>
          <AppText variant="tagline" color="textInverse" style={styles.title}>
            {HEALTH_CHECK.title}
          </AppText>
          <AppText variant="body" color="textInverseMuted" style={styles.text}>
            {HEALTH_CHECK.text}
          </AppText>
        </View>
        <View style={styles.art}>
          <Image source={ILLUSTRATION} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={HEALTH_CHECK.action}
        onPress={onStart}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
        <AppText variant="button" color="textPrimary">
          {HEALTH_CHECK.action}
        </AppText>
        <Icon name="arrow_back" size={20} color="textPrimary" direction="ltr" />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.primaryStrong,
    boxShadow: '0 12px 24px rgba(8, 26, 51, 0.22)',
  },
  glow: {
    position: 'absolute',
    top: -40,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  copy: { flex: 1, alignItems: 'flex-start', gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: palette.orange400,
  },
  title: { fontSize: 21, lineHeight: 31 },
  text: { lineHeight: 22 },
  art: {
    width: 96,
    height: 96,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(242, 140, 40, 0.45)',
  },
  cta: {
    height: 48,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: palette.orange400,
  },
  ctaPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});

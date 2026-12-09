import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, palette, radius, spacing } from '@/design-system';

type HealthCheckEmergencyCardProps = { eyebrow: string; text: string; action: string; onPress: () => void };

/**
 * Emergency card of the health check (reference 16), shown for "جالي إخطار": navy card with an
 * orange border, support icon, fast-response line, and the orange "call me now" button.
 */
export const HealthCheckEmergencyCard = memo(function HealthCheckEmergencyCard({ eyebrow, text, action, onPress }: HealthCheckEmergencyCardProps) {
  return (
    <View style={styles.card} accessibilityRole="alert">
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Icon name="support_agent" size={22} color="textPrimary" />
        </View>
        <View style={styles.copy}>
          <AppText variant="captionStrong" style={styles.eyebrow}>
            {eyebrow}
          </AppText>
          <AppText variant="captionStrong" color="textInverse" style={styles.text}>
            {text}
          </AppText>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={action}
        onPress={onPress}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
        <Icon name="call" size={18} color="textPrimary" />
        <AppText variant="button" color="textPrimary" style={styles.ctaText}>
          {action}
        </AppText>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg + 2,
    borderWidth: 1.5,
    borderColor: palette.orange400,
    backgroundColor: colors.primaryStrong,
    boxShadow: '0 10px 22px rgba(8, 26, 51, 0.2)',
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.orange400,
  },
  copy: { flex: 1, alignItems: 'flex-start', gap: 2 },
  eyebrow: { fontSize: 11.5, lineHeight: 17, color: palette.orange400 },
  text: { fontSize: 13.5, lineHeight: 22 },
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
  ctaText: { fontSize: 15 },
});

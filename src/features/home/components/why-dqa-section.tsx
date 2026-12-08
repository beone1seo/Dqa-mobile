import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, pageGutter, radius, spacing } from '@/design-system';

import { WHY_DQA } from '../home-content';

/** Full-width navy band "ليه تختار دقة؟" with four highlight cards. */
export const WhyDqaSection = memo(function WhyDqaSection() {
  return (
    <View style={styles.band}>
      <View style={styles.heading}>
        <AppText variant="tagline" color="textInverse" style={styles.title}>
          ليه تختار دقة؟
        </AppText>
        <AppText variant="caption" color="textInverseMuted">
          معاك خطوة بخطوة علشان تدير التزاماتك بثقة واطمئنان.
        </AppText>
      </View>
      <View style={styles.grid}>
        {WHY_DQA.map((item) => (
          <View key={item.id} style={styles.card}>
            <Icon name={item.icon} size={20} color="accent" />
            <AppText variant="captionStrong" color="textInverse" style={styles.cardTitle}>
              {item.title}
            </AppText>
            <AppText variant="caption" color="textInverseMuted">
              {item.text}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.primaryStrong,
    paddingHorizontal: pageGutter - 4,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  heading: { alignItems: 'flex-start', gap: 2 },
  title: { fontSize: 19, lineHeight: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  card: {
    width: '48.5%',
    minHeight: 120,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'flex-start',
    gap: 6,
  },
  cardTitle: { fontSize: 14 },
});

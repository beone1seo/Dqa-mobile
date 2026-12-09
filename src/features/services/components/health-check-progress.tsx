import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { colors, palette, radius } from '@/design-system';

type HealthCheckProgressProps = { label: string; caption: string; /** 0..1 */ progress: number };

/** Step line under the header (references 14, 16): orange step label, caption, progress bar from the start side. */
export const HealthCheckProgress = memo(function HealthCheckProgress({ label, caption, progress }: HealthCheckProgressProps) {
  return (
    <View style={styles.root} accessible accessibilityLabel={`${label}، ${caption}`}>
      <View style={styles.row}>
        <AppText variant="captionStrong" color="accentStrong" style={styles.label}>
          {label}
        </AppText>
        <AppText variant="caption" color="textPrimary" style={styles.caption}>
          {caption}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%` as const }]} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 11.5, lineHeight: 17 },
  caption: { fontSize: 11.5, lineHeight: 17 },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, overflow: 'hidden', flexDirection: 'row' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: palette.orange400 },
});

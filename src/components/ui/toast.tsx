import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontFamily, radius, spacing } from '@/design-system';

import { AppText } from './app-text';
import { Icon } from './icon';

/**
 * Short confirmation shown at the top of the screen, under the status bar / notch, then hidden
 * after `durationMs`. Announced to screen readers. Render it conditionally (`message` set).
 */
export function Toast({ message, onHide, durationMs = 4500 }: { message: string; onHide: () => void; durationMs?: number }) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const timer = setTimeout(onHide, durationMs);
    return () => clearTimeout(timer);
  }, [message, onHide, durationMs]);

  return (
    <Animated.View
      entering={FadeInUp.duration(280)}
      exiting={FadeOutUp.duration(220)}
      pointerEvents="box-none"
      style={[styles.wrap, { top: insets.top + spacing.xs }]}>
      <Animated.View style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Icon name="check_circle" size={20} color="textInverse" />
        <AppText style={styles.text}>{message}</AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center', zIndex: 50 },
  toast: {
    maxWidth: 480,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md + 2,
    backgroundColor: '#12704A',
    boxShadow: '0 10px 24px rgba(8, 26, 51, 0.25)',
  },
  text: { flexShrink: 1, fontFamily: fontFamily.arabic[600], fontSize: 13.5, lineHeight: 21, color: colors.textInverse, textAlign: 'right' },
});

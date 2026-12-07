import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from './app-text';
import { DirectionView } from './direction-view';

/**
 * Official DQA symbol variants: unmodified copies of png_dqa_symbol_*.png (1024x1024).
 * The mark fills ~80% of the canvas (818 / 1024); the built-in padding provides the official
 * optical centering, which matches the approved designs.
 */
const SYMBOLS = {
  /** Navy + orange, for light backgrounds. */
  dark: require('@/assets/images/brand/dqa-symbol-primary.png'),
  /** White + orange, for dark backgrounds. */
  light: require('@/assets/images/brand/dqa-symbol-white-orange.png'),
} as const;

/** `dark` = navy mark for light backgrounds; `light` = white mark for dark backgrounds. */
export type LogoTone = keyof typeof SYMBOLS;

/** Official DQA logo mark. */
export const LogoMark = memo(function LogoMark({ size, tone }: { size: number; tone: LogoTone }) {
  return (
    <Image
      source={SYMBOLS[tone]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityRole="image"
      accessibilityLabel="DQA"
    />
  );
});

/** Logo mark + "DQA" wordmark, used in screen headers. `tone="light"` is for dark backgrounds. */
export const BrandLockup = memo(function BrandLockup({ tone = 'dark' }: { tone?: LogoTone }) {
  return (
    // The brand lockup always reads left-to-right, regardless of the screen direction.
    <DirectionView direction="ltr" style={styles.lockup}>
      {/* 24pt visible mark, as in the design */}
      <LogoMark size={30} tone={tone} />
      <AppText variant="brand" color={tone === 'dark' ? 'textPrimary' : 'textInverse'}>
        DQA
      </AppText>
    </DirectionView>
  );
});

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});

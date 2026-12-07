import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { colors, spacing } from '@/design-system';

const BACKDROP = require('@/assets/images/splash/splash-backdrop.webp');

/** How long the brand splash stays on screen. */
export const SPLASH_DURATION_MS = 1800;

const BADGE_SIZE = 148;
/** Image box for an 82pt visible mark, as in the design (82 / 0.799). */
const MARK_SIZE = 103;

type BrandSplashProps = {
  /** Called once the splash has drawn its first frame (hide the native splash here). */
  onReady: () => void;
  /** Called when the splash has been visible for SPLASH_DURATION_MS. */
  onFinish: () => void;
};

/** Design screen 1: full-screen brand splash shown on every app launch. */
export const BrandSplash = memo(function BrandSplash({ onReady, onFinish }: BrandSplashProps) {
  useEffect(() => {
    const timer = setTimeout(onFinish, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <Animated.View style={styles.root} exiting={FadeOut.duration(350)} onLayout={onReady}>
      <StatusBar style="light" />
      <Image source={BACKDROP} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" />
      {/* Navy veil: tones the backdrop's waves and glows down to the reference design (screen 1). */}
      <View style={styles.veil} />

      <Animated.View style={styles.content} entering={FadeIn.duration(400)}>
        <View style={styles.badge}>
          <LogoMark size={MARK_SIZE} tone="light" />
        </View>
        <AppText variant="brandDisplay" color="textInverse" align="center" style={styles.wordmark}>
          DQA
        </AppText>
        <AppText variant="tagline" color="textInverse" align="center" style={styles.tagline}>
          دقة للحلول المالية والمراجعة
        </AppText>
        <AppText variant="overline" color="textInverseMuted" align="center" style={styles.overline}>
          FINANCIAL SOLUTIONS & AUDITING
        </AppText>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    // Same navy as the native splash (app.json), so the hand-off has no color jump.
    backgroundColor: colors.primary,
    zIndex: 10,
  },
  veil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 31, 60, 0.62)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: 'radial-gradient(circle at 35% 30%, rgba(255, 140, 110, 0.32) 0%, rgba(255, 120, 80, 0.08) 100%)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    boxShadow: '0 0 60px 14px rgba(240, 90, 34, 0.42), inset 0 0 22px rgba(240, 90, 34, 0.07)',
  },
  wordmark: {
    marginTop: spacing.xxl + 2,
  },
  tagline: {
    marginTop: 7,
    writingDirection: 'rtl',
  },
  overline: {
    marginTop: 6,
  },
});

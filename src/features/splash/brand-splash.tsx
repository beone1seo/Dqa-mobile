import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { colors, spacing } from '@/design-system';

/** Design asset webp_splash_screen_no_logo (739x1600): the navy wave background without the logo. */
const BACKGROUND = require('@/assets/images/splash/splash-background.webp');

/** How long the brand splash stays on screen once visible (the logo animation is included). */
export const SPLASH_DURATION_MS = 1900;
/** Logo travel from the top edge to its centred position. */
const DROP_MS = 900;
/** If the background image is slow to decode, the splash shows anyway (navy) after this. */
const IMAGE_TIMEOUT_MS = 500;

const BADGE_SIZE = 148;
/** Image box for an 82pt visible mark, as in the design (82 / 0.799). */
const MARK_SIZE = 103;

type BrandSplashProps = {
  /** Called once the splash is really painted (background displayed): hide the native splash here. */
  onReady: () => void;
  /** Called when the splash has been visible for SPLASH_DURATION_MS. */
  onFinish: () => void;
};

/**
 * Design screen 1 (reference 1.png): full-screen brand splash on every launch.
 *
 * Hand-off without a black flash: the native splash (app.json) is plain navy (#0A1F3C, no logo),
 * the same color as this view and as the app's root background. The native splash is only hidden
 * once this view's background image is displayed, so nothing dark or blank is ever visible in
 * between. The official DQA logo then drops from the top of the screen into its centred position
 * (decelerating), the wordmark and taglines fade in under it, and the wave background stays
 * visible throughout.
 */
export const BrandSplash = memo(function BrandSplash({ onReady, onFinish }: BrandSplashProps) {
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState(false);
  const readyCalled = useRef(false);
  const drop = useSharedValue(0);
  const text = useSharedValue(0);

  const reveal = useCallback(() => {
    if (readyCalled.current) return;
    readyCalled.current = true;
    setShown(true);
    onReady();
  }, [onReady]);

  // Fallback: show the splash even if the image never reports being displayed.
  useEffect(() => {
    const timer = setTimeout(reveal, IMAGE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    if (!shown) return;
    drop.value = withTiming(1, { duration: DROP_MS, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    text.value = withDelay(DROP_MS - 250, withTiming(1, { duration: 450 }));
    const timer = setTimeout(onFinish, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [shown, drop, text, onFinish]);

  // Starts above the top edge (whole badge hidden), ends at the centre of the group.
  const startOffset = -(height / 2 + BADGE_SIZE);
  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.value * 3),
    transform: [{ translateY: (1 - drop.value) * startOffset }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateY: (1 - text.value) * 10 }],
  }));

  return (
    <Animated.View style={styles.root} exiting={FadeOut.duration(350)}>
      <StatusBar style="light" />
      {/* Cover + center: fills any aspect ratio without stretching; the waves sit at the corners as in reference 1. */}
      <Image
        source={BACKGROUND}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
        priority="high"
        transition={0}
        onDisplay={reveal}
        onError={reveal}
      />

      <View style={styles.content}>
        <Animated.View style={[styles.badge, logoStyle]}>
          <LogoMark size={MARK_SIZE} tone="light" />
        </Animated.View>
        <Animated.View style={[styles.texts, textStyle]}>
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
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    // Same navy as the native splash and the root background (app.json), so the hand-off has no color jump.
    backgroundColor: colors.primary,
    zIndex: 10,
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
  texts: { alignItems: 'center' },
  wordmark: { marginTop: spacing.xxl + 2 },
  tagline: { marginTop: 7, writingDirection: 'rtl' },
  overline: { marginTop: 6 },
});

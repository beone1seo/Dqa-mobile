import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { radius as radii } from '@/design-system';

/**
 * Content-shaped loading placeholders.
 *
 *  - <SkeletonGroup> wraps one loading section (a card, a list, a grid): it owns a single pulse
 *    animation shared by all its blocks, is announced as "busy" to screen readers, and stays
 *    invisible for the first `delayMs` (layout already reserved) so very short requests never flash.
 *  - <Skeleton> is one block; <SkeletonText> is a text line sized like the real text.
 *  - Reduced motion: the pulse is replaced by a static tone.
 *
 * Skeletons only stand in for data that is not loaded yet: callers keep showing cached data while
 * refetching, and render their own empty / error states.
 */

/** Bone colors: on light surfaces, and on the navy (inverse) cards. */
const BONE = '#E7ECF3';
const BONE_INVERSE = 'rgba(255, 255, 255, 0.14)';
const DEFAULT_DELAY_MS = 150;

type Pulse = SharedValue<number>;
const PulseContext = createContext<{ pulse: Pulse; inverse: boolean } | null>(null);

function useShownAfter(delayMs: number): boolean {
  const [shown, setShown] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return shown;
}

type SkeletonGroupProps = {
  /** Announced to screen readers, e.g. "جارٍ تحميل الخدمات". */
  label: string;
  /** Blocks drawn on a navy surface. */
  inverse?: boolean;
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function SkeletonGroup({ label, inverse = false, delayMs = DEFAULT_DELAY_MS, style, children }: SkeletonGroupProps) {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  const shown = useShownAfter(delayMs);

  useEffect(() => {
    if (reducedMotion) {
      pulse.set(0.75);
      return undefined;
    }
    pulse.set(withRepeat(withTiming(0.45, { duration: 850, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(pulse);
  }, [reducedMotion, pulse]);

  return (
    <View
      style={[style, !shown && styles.hidden]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}>
      <PulseContext value={{ pulse, inverse }}>{children}</PulseContext>
    </View>
  );
}

type SkeletonProps = {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  /** e.g. 16 / 9 for an image placeholder (with a width). */
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
};

/** One placeholder block. Inside a <SkeletonGroup> it pulses with the group. */
export function Skeleton({ width, height, radius = radii.sm, aspectRatio, style }: SkeletonProps) {
  const group = use(PulseContext);
  const pulse = group?.pulse;
  const animated = useAnimatedStyle(() => ({ opacity: pulse ? pulse.get() : 1 }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, aspectRatio, backgroundColor: group?.inverse ? BONE_INVERSE : BONE }, style, animated]}
    />
  );
}

type SkeletonTextProps = {
  /** Line height of the real text, so the placeholder takes exactly its space. */
  lineHeight: number;
  /** Bar width (the last line of a paragraph is usually shorter). */
  width?: DimensionValue;
  /** Number of lines. */
  lines?: number;
  /** Width of the last line when lines > 1. */
  lastLineWidth?: DimensionValue;
  /** Centered text (e.g. card titles) or text starting on the reading side. */
  align?: 'start' | 'center';
  style?: StyleProp<ViewStyle>;
};

/** Text placeholder: one bar per line, centered in the real line height (about the glyph height). */
export function SkeletonText({ lineHeight, width = '100%', lines = 1, lastLineWidth = '60%', align = 'start', style }: SkeletonTextProps) {
  const bar = Math.max(6, Math.round(lineHeight * 0.55));
  return (
    <View style={[styles.text, style]}>
      {Array.from({ length: lines }, (_, index) => (
        <View key={index} style={[styles.line, align === 'center' && styles.centered, { height: lineHeight }]}>
          <Skeleton width={lines > 1 && index === lines - 1 ? lastLineWidth : width} height={bar} radius={bar / 2} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  text: { alignSelf: 'stretch' },
  // Bars start on the reading side (right in RTL), like the text they stand for.
  line: { width: '100%', justifyContent: 'center', alignItems: 'flex-start' },
  centered: { alignItems: 'center' },
});

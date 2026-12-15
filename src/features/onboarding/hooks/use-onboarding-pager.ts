import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const SETTLE = { duration: 320, easing: Easing.out(Easing.cubic) };
/** Resistance when dragging past the first / last slide. */
const EDGE_RESISTANCE = 0.25;
/** How far (in pages) the release velocity projects the position; makes quick flicks change page. */
const VELOCITY_PROJECTION = 0.18;

type PagerOptions = {
  count: number;
  index: number;
  width: number;
  /** 'rtl': the next slide sits on the left, so swiping right moves forward. */
  direction: 'rtl' | 'ltr';
  onIndexChange: (index: number) => void;
};

export function useOnboardingPager({ count, index, width, direction, onIndexChange }: PagerOptions): {
  position: SharedValue<number>;
  gesture: ReturnType<typeof usePanGesture>;
} {
  const position = useSharedValue(index);
  const start = useSharedValue(index);
  const pageWidth = useSharedValue(width);
  const sign = direction === 'rtl' ? 1 : -1;
  const last = count - 1;

  useEffect(() => {
    pageWidth.set(width);
  }, [pageWidth, width]);

  // Button-driven page changes (and the end of a swipe) settle on the current index.
  useEffect(() => {
    position.set(withTiming(index, SETTLE));
  }, [position, index]);

  const gesture = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onActivate: () => {
      'worklet';
      cancelAnimation(position);
      start.set(position.get());
    },
    onUpdate: (event) => {
      'worklet';
      const w = pageWidth.get();
      if (w <= 0) return;
      let next = start.get() + (sign * event.translationX) / w;
      if (next < 0) next *= EDGE_RESISTANCE;
      else if (next > last) next = last + (next - last) * EDGE_RESISTANCE;
      position.set(next);
    },
    onDeactivate: (event) => {
      'worklet';
      const w = pageWidth.get();
      const from = Math.round(start.get());
      const projected = position.get() + (w > 0 ? (sign * event.velocityX) / w : 0) * VELOCITY_PROJECTION;
      // One page per swipe, within bounds.
      const target = Math.min(last, Math.max(0, Math.min(from + 1, Math.max(from - 1, Math.round(projected)))));
      position.set(withTiming(target, SETTLE));
      if (target !== from) scheduleOnRN(onIndexChange, target);
    },
  });

  return { position, gesture };
}

import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { OnboardingSlide as Slide } from '../onboarding-slides';
import { useOnboardingPager } from '../hooks/use-onboarding-pager';
import { OnboardingSlide } from './onboarding-slide';

type OnboardingPagerProps = {
  slides: readonly Slide[];
  index: number;
  onIndexChange: (index: number) => void;
};

/** Swipeable slide track (RTL: the next slide comes in from the left). */
export function OnboardingPager({ slides, index, onIndexChange }: OnboardingPagerProps) {
  const window = useWindowDimensions();
  const [width, setWidth] = useState(window.width);
  const { position, gesture } = useOnboardingPager({ count: slides.length, index, width, direction: 'rtl', onIndexChange });

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.track} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {slides.map((slide, i) => (
          <PagerPage key={slide.key} page={i} position={position} width={width} active={i === index}>
            <OnboardingSlide slide={slide} />
          </PagerPage>
        ))}
      </View>
    </GestureDetector>
  );
}

type PagerPageProps = {
  page: number;
  position: SharedValue<number>;
  width: number;
  active: boolean;
  children: React.ReactNode;
};

function PagerPage({ page, position, width, active, children }: PagerPageProps) {
  const style = useAnimatedStyle(() => {
    const offset = page - position.get();
    return {
      // RTL: later pages are placed to the left (negative x).
      transform: [{ translateX: -offset * width }],
      opacity: Math.abs(offset) > 1.5 ? 0 : 1,
    };
  });

  return (
    <Animated.View
      style={[styles.page, style]}
      // Only the current slide is exposed to screen readers.
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      pointerEvents={active ? 'auto' : 'none'}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, overflow: 'hidden' },
  page: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
});

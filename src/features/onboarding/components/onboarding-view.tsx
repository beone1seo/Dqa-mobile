import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { PaginationDots } from '@/components/ui/pagination-dots';
import { Screen } from '@/components/ui/screen';
import { spacing } from '@/design-system';

import { ONBOARDING_COPY, type OnboardingSlide as Slide } from '../onboarding-slides';
import { OnboardingHeader } from './onboarding-header';
import { OnboardingPager } from './onboarding-pager';

type OnboardingViewProps = {
  slides: readonly Slide[];
  index: number;
  /** Called when a swipe settles on another slide. */
  onIndexChange: (index: number) => void;
  onNext: () => void;
  onSkip: () => void;
};

/** Presentational onboarding screen. Navigation and persistence live in the route. */
export function OnboardingView({ slides, index, onIndexChange, onNext, onSkip }: OnboardingViewProps) {
  const isLast = index === slides.length - 1;

  return (
    <Screen>
      <StatusBar style="dark" />
      <OnboardingHeader skipLabel={ONBOARDING_COPY.skip} onSkip={onSkip} />

      <View style={styles.content}>
        <OnboardingPager slides={slides} index={index} onIndexChange={onIndexChange} />
      </View>

      <View style={styles.footer}>
        <PaginationDots count={slides.length} activeIndex={index} accessibilityLabel={`${index + 1} / ${slides.length}`} />
        <Button
          label={isLast ? ONBOARDING_COPY.start : ONBOARDING_COPY.next}
          variant={isLast ? 'accent' : 'primary'}
          onPress={onNext}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg + 2,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg + 2,
  },
});

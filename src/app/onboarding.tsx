import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

import { OnboardingView } from '@/features/onboarding/components/onboarding-view';
import { useOnboarding } from '@/context/onboarding-context';
import { ONBOARDING_SLIDES } from '@/features/onboarding/onboarding-slides';

export default function OnboardingRoute() {
  const { complete } = useOnboarding();
  const [index, setIndex] = useState(0);
  const isLast = index === ONBOARDING_SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) complete();
    else setIndex(index + 1);
  };

  // Android back button returns to the previous slide instead of leaving the app.
  useEffect(() => {
    if (index === 0) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setIndex((current) => Math.max(0, current - 1));
      return true;
    });
    return () => subscription.remove();
  }, [index]);

  return <OnboardingView slides={ONBOARDING_SLIDES} index={index} onIndexChange={setIndex} onNext={handleNext} onSkip={complete} />;
}

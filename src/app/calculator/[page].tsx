import { Redirect, useLocalSearchParams } from 'expo-router';

import { CalculatorAuthGate } from '@/features/calculators/components/calculator-auth-gate';
import { CalculatorSectionScreen, isCalculatorPageKey } from '@/features/calculators/components/calculator-section-screen';

/** /calculator/tax | advisor | references (signed-in users only); any other key goes back to the main calculator screen. */
export default function CalculatorPageRoute() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (!isCalculatorPageKey(page)) return <Redirect href="/calculator" />;
  return (
    <CalculatorAuthGate page={page}>
      <CalculatorSectionScreen key={page} pageKey={page} />
    </CalculatorAuthGate>
  );
}

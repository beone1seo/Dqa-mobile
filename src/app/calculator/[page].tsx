import { Redirect, useLocalSearchParams } from 'expo-router';

import { CalculatorSectionScreen, isCalculatorPageKey } from '@/features/calculators/components/calculator-section-screen';

/** /calculator/tax | advisor | references; any other key goes back to the main calculator screen. */
export default function CalculatorPageRoute() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (!isCalculatorPageKey(page)) return <Redirect href="/calculator" />;
  return <CalculatorSectionScreen key={page} pageKey={page} />;
}

import { CalculatorAuthGate } from '@/features/calculators/components/calculator-auth-gate';
import { CalculatorHomeScreen } from '@/features/calculators/components/calculator-home-screen';

/** "الآلة الحاسبة" (signed-in users only): the three pages, managed in the Dashboard's "إدارة الآلة الحاسبة". */
export default function CalculatorRoute() {
  return (
    <CalculatorAuthGate page={null}>
      <CalculatorHomeScreen />
    </CalculatorAuthGate>
  );
}

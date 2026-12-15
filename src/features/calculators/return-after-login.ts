import { router } from 'expo-router';
import { useEffect } from 'react';

import type { CalculatorPageKey } from '@/api/calculators';

type CalculatorReturn = { page: CalculatorPageKey | null };

let pending: CalculatorReturn | null = null;

/** `page`: tax / advisor / references, or null for the main calculator screen. */
export function returnToCalculatorAfterLogin(page: CalculatorPageKey | null): void {
  pending = { page };
}

/** The calculator screen to reopen, once. */
function takeCalculatorReturn(): CalculatorReturn | null {
  const value = pending;
  pending = null;
  return value;
}

/** After signing in: reopens the calculator screen a guest tried to open. */
export function useReturnToCalculator(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return undefined;
    // Once the signed-in screens are mounted.
    const timer = setTimeout(() => {
      const target = takeCalculatorReturn();
      if (!target) return;
      if (target.page) router.push({ pathname: '/calculator/[page]', params: { page: target.page } });
      else router.push('/calculator');
    }, 0);
    return () => clearTimeout(timer);
  }, [enabled]);
}

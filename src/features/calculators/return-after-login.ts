import { router } from 'expo-router';
import { useEffect } from 'react';

import type { CalculatorPageKey } from '@/api/calculators';

/**
 * "الآلة الحاسبة" is for signed-in users only (the API answers guests 401). A guest who opens it is
 * sent to Login (CalculatorAuthGate); the calculator screen they asked for is kept here and opened
 * again right after signing in, as the services do with their questions (questionnaire/draft.ts).
 */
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

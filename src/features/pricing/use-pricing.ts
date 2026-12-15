import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { pricingApi, type Pricing } from '@/api/pricing';

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  pricing: Pricing | null;
  /** Pull to refresh in progress (the prices stay on screen). */
  refreshing: boolean;
  error: string | null;
};

const INITIAL: State = { status: 'loading', pricing: null, refreshing: false, error: null };

export function usePricing() {
  const [state, setState] = useState<State>(INITIAL);
  const request = useRef(0);

  const load = useCallback(async (mode: 'silent' | 'pull' = 'silent') => {
    const id = ++request.current;
    setState((s) => ({ ...s, status: s.pricing ? 'ready' : 'loading', refreshing: mode === 'pull', error: null }));
    try {
      const pricing = await pricingApi.get();
      if (id !== request.current) return;
      setState({ status: 'ready', pricing, refreshing: false, error: null });
    } catch (error) {
      if (id !== request.current) return;
      const message = isApiClientError(error) ? error.message : 'تعذر تحميل الأسعار، حاول مرة أخرى';
      setState((s) => ({ ...s, status: s.pricing ? 'ready' : 'error', refreshing: false, error: message }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        request.current += 1;
      };
    }, [load]),
  );

  return {
    ...state,
    retry: useCallback(() => void load(), [load]),
    refresh: useCallback(() => void load('pull'), [load]),
  };
}

/** "4,000 جنيه مصري" (Latin digits with thousands separators, as in the design). */
export function formatPrice(amount: number, currency: string): string {
  const value = Number.isFinite(amount) ? String(Math.round(amount * 100) / 100).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  return [value, currency].filter(Boolean).join(' ');
}

import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { calculatorsApi, type CalculateBody, type CalculatorIndex, type CalculatorPage, type CalculatorPageKey } from '@/api/calculators';
import { toAsciiDigits } from '@/utils/digits';

type LoadState<T> = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  data: T | null;
  refreshing: boolean;
  error: string | null;
  /** HTTP status of the failure (404: the page is hidden or does not exist). */
  errorStatus: number | null;
};

/**
 * Loads `fetcher` when the screen gains focus (a change saved in the Dashboard shows when the user
 * comes back) and on pull to refresh; a failed refresh keeps what is on screen (as usePricing).
 */
function useFocusedResource<T>(fetcher: () => Promise<T>, fallbackError: string) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading', data: null, refreshing: false, error: null, errorStatus: null });
  const request = useRef(0);

  const load = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const id = ++request.current;
      setState((s) => ({ ...s, status: s.data ? 'ready' : 'loading', refreshing: mode === 'pull', error: null, errorStatus: null }));
      try {
        const data = await fetcher();
        if (id !== request.current) return;
        setState({ status: 'ready', data, refreshing: false, error: null, errorStatus: null });
      } catch (error) {
        if (id !== request.current) return;
        const message = isApiClientError(error) ? error.message : fallbackError;
        const errorStatus = isApiClientError(error) ? (error.status ?? null) : null;
        // A page hidden in the meantime (404) is not kept on screen.
        setState((s) => ({ ...s, status: s.data && errorStatus !== 404 ? 'ready' : 'error', data: errorStatus === 404 ? null : s.data, refreshing: false, error: message, errorStatus }));
      }
    },
    [fetcher, fallbackError],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        request.current += 1;
      };
    }, [load]),
  );

  return { ...state, retry: useCallback(() => void load(), [load]), refresh: useCallback(() => void load('pull'), [load]) };
}

/** "الآلة الحاسبة": the visible pages (GET /api/calculators). */
export function useCalculatorsIndex() {
  return useFocusedResource<CalculatorIndex>(calculatorsApi.index, 'تعذر تحميل الآلة الحاسبة، حاول مرة أخرى');
}

/** One page with its visible tools (GET /api/calculators/pages/:key). */
export function useCalculatorPage(key: CalculatorPageKey) {
  const fetcher = useCallback(() => calculatorsApi.page(key), [key]);
  return useFocusedResource<CalculatorPage>(fetcher, 'تعذر تحميل الصفحة، حاول مرة أخرى');
}

/**
 * One calculation on the backend (POST /api/calculators/tools/:key/calculate): the app never
 * computes a tax or picks a recommendation itself.
 */
export function useCalculation<R>(toolKey: string) {
  const [state, setState] = useState<{ result: R | null; loading: boolean; error: string | null; fieldErrors: Record<string, string> }>({
    result: null,
    loading: false,
    error: null,
    fieldErrors: {},
  });
  const request = useRef(0);

  const run = useCallback(
    async (body: CalculateBody) => {
      const id = ++request.current;
      setState((s) => ({ ...s, loading: true, error: null, fieldErrors: {} }));
      try {
        const response = await calculatorsApi.calculate<R>(toolKey, body);
        if (id !== request.current) return;
        setState({ result: response.result, loading: false, error: null, fieldErrors: {} });
      } catch (error) {
        if (id !== request.current) return;
        const fieldErrors = isApiClientError(error) ? (error.fieldErrors ?? {}) : {};
        const message = Object.keys(fieldErrors).length ? null : isApiClientError(error) ? error.message : 'تعذر إجراء الحساب، حاول مرة أخرى';
        setState({ result: null, loading: false, error: message, fieldErrors });
      }
    },
    [toolKey],
  );

  const reset = useCallback(() => {
    request.current += 1;
    setState({ result: null, loading: false, error: null, fieldErrors: {} });
  }, []);

  return { ...state, run, reset };
}

/** "1٬500" / "١٥٠٠" -> "1500" (the backend accepts a numeric string). */
export function normalizeAmount(value: string): string {
  return toAsciiDigits(value).replace(/[\s,٬،]/g, '').replace('٫', '.');
}

/** 1500.5 -> "1,500.5 جنيه" (Latin digits, as the prices). */
export function formatEgp(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  const [whole, fraction] = (Math.round(value * 100) / 100).toFixed(2).split('.');
  const grouped = (whole ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${fraction && fraction !== '00' ? `${grouped}.${fraction}` : grouped} جنيه`;
}

/** 0.015 -> "1.5%". */
export function formatRate(rate: number | null | undefined): string {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return '';
  return `${Number((rate * 100).toFixed(4))}%`;
}

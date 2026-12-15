import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { pagesApi, type ContentPage, type ContentPageKey } from '@/api/pages';

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  page: ContentPage | null;
  /** Pull to refresh in progress (the page stays on screen). */
  refreshing: boolean;
  error: string | null;
};

const INITIAL: State = { status: 'loading', page: null, refreshing: false, error: null };

function loadErrorMessage(error: unknown): string {
  if (isApiClientError(error) && error.code === 'CONTENT_PAGE_NOT_FOUND') return 'هذه الصفحة غير متاحة حاليًا';
  return isApiClientError(error) ? error.message : 'تعذر تحميل الصفحة، حاول مرة أخرى';
}

export function useContentPage(key: ContentPageKey) {
  const [state, setState] = useState<State>(INITIAL);
  const request = useRef(0);

  const load = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const id = ++request.current;
      setState((s) => ({ ...s, status: s.page ? 'ready' : 'loading', refreshing: mode === 'pull', error: null }));
      try {
        const page = await pagesApi.get(key);
        if (id !== request.current) return;
        setState({ status: 'ready', page, refreshing: false, error: null });
      } catch (error) {
        if (id !== request.current) return;
        const message = loadErrorMessage(error);
        setState((s) => ({ ...s, status: s.page ? 'ready' : 'error', refreshing: false, error: message }));
      }
    },
    [key],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
      // Leaving the screen: ignore an answer still in flight.
      return () => {
        request.current += 1;
      };
    }, [load]),
  );

  return {
    ...state,
    /** Retry after an error (shows the skeleton again only when nothing is loaded yet). */
    retry: useCallback(() => void load(), [load]),
    /** Pull to refresh. */
    refresh: useCallback(() => void load('pull'), [load]),
  };
}

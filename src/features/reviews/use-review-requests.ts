import { useCallback, useRef, useState } from 'react';

import { reviewsApi, type ReviewRequestSummary, type ReviewStatus } from '@/api/reviews';
import { errorMessage } from '@/features/documents/use-documents';

const PAGE_SIZE = 20;

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  items: ReviewRequestSummary[];
  /** Status filter the loaded items belong to (null = all). */
  itemsStatus: ReviewStatus | null;
  page: number;
  totalPages: number;
  total: number;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
};

const INITIAL: State = { status: 'idle', items: [], itemsStatus: null, page: 1, totalPages: 1, total: 0, refreshing: false, loadingMore: false, error: null };

/**
 * The signed-in customer's review requests (GET /api/review-requests), backend data only. Same
 * behaviour as the documents list: skeleton until the first answer, later refreshes (focus, pull
 * to refresh, filter) keep the current list on screen; more pages on scroll.
 */
export function useReviewRequests() {
  const [state, setState] = useState<State>(INITIAL);
  const [filter, setFilterState] = useState<ReviewStatus | null>(null);
  const request = useRef(0);
  const filterRef = useRef<ReviewStatus | null>(null);

  const load = useCallback(async (status: ReviewStatus | null, mode: 'silent' | 'pull') => {
    const id = ++request.current;
    setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'loading', refreshing: mode === 'pull', error: null }));
    try {
      const page = await reviewsApi.list({ ...(status && { status }), page: 1, limit: PAGE_SIZE });
      if (id !== request.current) return;
      setState({
        status: 'ready',
        items: page.items,
        itemsStatus: status,
        page: page.page,
        totalPages: page.totalPages,
        total: page.total,
        refreshing: false,
        loadingMore: false,
        error: null,
      });
    } catch (error) {
      if (id !== request.current) return;
      const message = errorMessage(error, 'تعذر تحميل طلباتك، حاول مرة أخرى');
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', refreshing: false, error: message }));
    }
  }, []);

  const refresh = useCallback((mode: 'silent' | 'pull' = 'silent') => load(filterRef.current, mode), [load]);

  const setFilter = useCallback(
    (status: ReviewStatus | null) => {
      filterRef.current = status;
      setFilterState(status);
      void load(status, 'silent');
    },
    [load],
  );

  const loadMore = useCallback(async () => {
    const current = state;
    if (current.status !== 'ready' || current.loadingMore || current.page >= current.totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await reviewsApi.list({ ...(current.itemsStatus && { status: current.itemsStatus }), page: current.page + 1, limit: PAGE_SIZE });
      if (id !== request.current) return;
      setState((s) => {
        const known = new Set(s.items.map((item) => item.id));
        return {
          ...s,
          items: [...s.items, ...next.items.filter((item) => !known.has(item.id))],
          page: next.page,
          totalPages: next.totalPages,
          total: next.total,
          loadingMore: false,
        };
      });
    } catch (error) {
      if (id !== request.current) return;
      setState((s) => ({ ...s, loadingMore: false, error: errorMessage(error, 'تعذر تحميل المزيد من الطلبات') }));
    }
  }, [state]);

  return {
    ...state,
    filter,
    switchingFilter: state.status === 'ready' && state.itemsStatus !== filter,
    hasMore: state.page < state.totalPages,
    refresh,
    setFilter,
    loadMore,
  };
}

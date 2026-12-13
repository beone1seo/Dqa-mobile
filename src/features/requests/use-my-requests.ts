import { useCallback, useRef, useState } from 'react';

import { myRequestsApi, type MyRequest, type MyRequestsPage, type RequestType } from '@/api/requests';
import { errorMessage } from '@/features/documents/use-documents';

const PAGE_SIZE = 20;

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  items: MyRequest[];
  /** Filter the loaded items belong to (null = all). */
  itemsType: RequestType | null;
  counts: MyRequestsPage['counts'] | null;
  page: number;
  totalPages: number;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
};

const INITIAL: State = { status: 'loading', items: [], itemsType: null, counts: null, page: 1, totalPages: 1, refreshing: false, loadingMore: false, error: null };

/**
 * "طلباتي": service requests, document reviews and contact messages of the signed-in customer in one
 * list, latest activity first (GET /api/my-requests). Refreshes keep the current list on screen.
 */
export function useMyRequests() {
  const [state, setState] = useState<State>(INITIAL);
  const [type, setTypeState] = useState<RequestType | null>(null);
  const typeRef = useRef<RequestType | null>(null);
  const request = useRef(0);

  const refresh = useCallback(async (mode: 'silent' | 'pull' = 'silent') => {
    const id = ++request.current;
    const wanted = typeRef.current;
    setState((s) => ({ ...s, status: s.status === 'error' ? 'loading' : s.status, refreshing: mode === 'pull', loadingMore: false, error: null }));
    try {
      const { items, counts, page, totalPages } = await myRequestsApi.list({ ...(wanted && { type: wanted }), page: 1, limit: PAGE_SIZE });
      if (id === request.current) setState({ status: 'ready', items, itemsType: wanted, counts, page, totalPages, refreshing: false, loadingMore: false, error: null });
    } catch (error) {
      if (id !== request.current) return;
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', refreshing: false, error: errorMessage(error, 'تعذر تحميل طلباتك، حاول مرة أخرى') }));
    }
  }, []);

  const setType = useCallback(
    (next: RequestType | null) => {
      typeRef.current = next;
      setTypeState(next);
      void refresh();
    },
    [refresh],
  );

  const { status, loadingMore, page, totalPages, itemsType } = state;
  const loadMore = useCallback(async () => {
    if (status !== 'ready' || loadingMore || page >= totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await myRequestsApi.list({ ...(itemsType && { type: itemsType }), page: page + 1, limit: PAGE_SIZE });
      if (id !== request.current) return;
      setState((s) => {
        const known = new Set(s.items.map((item) => item.id));
        return { ...s, items: [...s.items, ...next.items.filter((item) => !known.has(item.id))], counts: next.counts, page: next.page, totalPages: next.totalPages, loadingMore: false };
      });
    } catch {
      // Scrolling again retries.
      if (id === request.current) setState((s) => ({ ...s, loadingMore: false }));
    }
  }, [status, loadingMore, page, totalPages, itemsType]);

  return { ...state, type, switchingType: status === 'ready' && itemsType !== type, refresh, setType, loadMore };
}

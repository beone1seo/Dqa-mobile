import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { myRequestsApi, type MyRequest, type MyRequestsPage, type RequestType } from '@/api/requests';
import { errorMessage } from '@/features/documents/use-documents';

const PAGE_SIZE = 20;
/** Fewer submitted requests than this on screen (contact messages filtered out): the next page is read. */
const MIN_VISIBLE = 8;

/** Request filters of the "الطلبات المقدمة" section (contact messages have their own section). */
export type SubmittedRequestType = Exclude<RequestType, 'contact'>;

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
  /** The last "next page" failed: no automatic retry until the next refresh or scroll. */
  moreFailed: boolean;
  error: string | null;
};

const INITIAL: State = { status: 'loading', items: [], itemsType: null, counts: null, page: 1, totalPages: 1, refreshing: false, loadingMore: false, moreFailed: false, error: null };

/**
 * "طلباتي" -> "الطلبات المقدمة": the service requests and document reviews of the signed-in customer,
 * latest activity first (GET /api/my-requests). Contact messages are shown in the conversations
 * section, so they are left out here (`items`); `counts.requests` counts the submitted requests only.
 * Refreshes keep the current list on screen.
 */
export function useMyRequests() {
  const [state, setState] = useState<State>(INITIAL);
  const [type, setTypeState] = useState<SubmittedRequestType | null>(null);
  const typeRef = useRef<SubmittedRequestType | null>(null);
  const request = useRef(0);

  const refresh = useCallback(async (mode: 'silent' | 'pull' = 'silent') => {
    const id = ++request.current;
    const wanted = typeRef.current;
    setState((s) => ({ ...s, status: s.status === 'error' ? 'loading' : s.status, refreshing: mode === 'pull', loadingMore: false, error: null }));
    try {
      const { items, counts, page, totalPages } = await myRequestsApi.list({ ...(wanted && { type: wanted }), page: 1, limit: PAGE_SIZE });
      if (id === request.current) setState({ status: 'ready', items, itemsType: wanted, counts, page, totalPages, refreshing: false, loadingMore: false, moreFailed: false, error: null });
    } catch (error) {
      if (id !== request.current) return;
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', refreshing: false, error: errorMessage(error, 'تعذر تحميل طلباتك، حاول مرة أخرى') }));
    }
  }, []);

  const setType = useCallback(
    (next: SubmittedRequestType | null) => {
      typeRef.current = next;
      setTypeState(next);
      void refresh();
    },
    [refresh],
  );

  const { status, loadingMore, page, totalPages, itemsType, moreFailed } = state;
  const loadMore = useCallback(async () => {
    if (status !== 'ready' || loadingMore || page >= totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true, moreFailed: false }));
    try {
      const next = await myRequestsApi.list({ ...(itemsType && { type: itemsType }), page: page + 1, limit: PAGE_SIZE });
      if (id !== request.current) return;
      setState((s) => {
        const known = new Set(s.items.map((item) => item.id));
        return { ...s, items: [...s.items, ...next.items.filter((item) => !known.has(item.id))], counts: next.counts, page: next.page, totalPages: next.totalPages, loadingMore: false };
      });
    } catch {
      // Scrolling again retries.
      if (id === request.current) setState((s) => ({ ...s, loadingMore: false, moreFailed: true }));
    }
  }, [status, loadingMore, page, totalPages, itemsType]);

  // "الكل" is read without a type (every kind, contact messages included) and filtered here, so the
  // list works with every backend version.
  const items = useMemo(() => state.items.filter((item) => item.kind !== 'contact'), [state.items]);
  const counts = useMemo(() => (state.counts ? { ...state.counts, requests: state.counts.service + state.counts.documents } : null), [state.counts]);
  const switchingType = status === 'ready' && itemsType !== type;

  // A page made mostly of contact messages: read on until the screen has enough requests.
  useEffect(() => {
    if (status === 'ready' && !switchingType && !loadingMore && !moreFailed && items.length < MIN_VISIBLE && page < totalPages) void loadMore();
  }, [status, switchingType, loadingMore, moreFailed, items.length, page, totalPages, loadMore]);

  return { ...state, items, counts, type, switchingType, refresh, setType, loadMore };
}

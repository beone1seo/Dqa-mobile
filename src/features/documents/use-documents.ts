import { useCallback, useEffect, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { documentsApi, type CustomerDocument, type DocumentCategory, type DocumentSummary } from '@/api/documents';

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 350;

/** What the list shows: a category (null = all) and the document names searched for. */
type Query = { category: DocumentCategory | null; search: string };
const ALL: Query = { category: null, search: '' };
const sameQuery = (a: Query, b: Query) => a.category === b.category && a.search === b.search;
const queryParams = ({ category, search }: Query) => ({ ...(category && { category }), ...(search && { search }) });

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  summary: DocumentSummary | null;
  items: CustomerDocument[];
  /** Query the loaded items belong to. */
  itemsQuery: Query;
  page: number;
  totalPages: number;
  /** Documents matching the current filter (server count). */
  total: number;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
};

const INITIAL: State = {
  status: 'idle',
  summary: null,
  items: [],
  itemsQuery: ALL,
  page: 1,
  totalPages: 1,
  total: 0,
  refreshing: false,
  loadingMore: false,
  error: null,
};

export const errorMessage = (error: unknown, fallback: string) => (isApiClientError(error) ? error.message : fallback);

/**
 * The signed-in customer's documents and their counts, from the backend only (no cached or sample
 * data). The skeleton is shown until the first answer; later refreshes (screen focus, pull to
 * refresh, after an upload / rename / delete) keep the current list on screen. An expired session
 * is renewed by the API client; if it cannot be, the user is signed out by the auth context.
 */
export function useDocuments() {
  const [state, setState] = useState<State>(INITIAL);
  const [query, setQueryState] = useState<Query>(ALL);
  const [searchText, setSearchText] = useState('');
  const request = useRef(0);
  const queryRef = useRef<Query>(ALL);

  const load = useCallback(async (wanted: Query, mode: 'silent' | 'pull') => {
    const id = ++request.current;
    setState((s) => ({
      ...s,
      status: s.status === 'ready' ? 'ready' : 'loading',
      refreshing: mode === 'pull',
      error: null,
    }));
    try {
      const [page, summary] = await Promise.all([
        documentsApi.list({ ...queryParams(wanted), page: 1, limit: PAGE_SIZE }),
        documentsApi.summary(),
      ]);
      if (id !== request.current) return;
      setState({
        status: 'ready',
        summary,
        items: page.items,
        itemsQuery: wanted,
        page: page.page,
        totalPages: page.totalPages,
        total: page.total,
        refreshing: false,
        loadingMore: false,
        error: null,
      });
    } catch (error) {
      if (id !== request.current) return;
      const message = errorMessage(error, 'تعذر تحميل المستندات، حاول مرة أخرى');
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', refreshing: false, error: message }));
    }
  }, []);

  /** Reload the current filter; `pull` shows the pull-to-refresh spinner. */
  const refresh = useCallback((mode: 'silent' | 'pull' = 'silent') => load(queryRef.current, mode), [load]);

  const setQuery = useCallback(
    (update: Partial<Query>) => {
      const next = { ...queryRef.current, ...update };
      if (sameQuery(next, queryRef.current)) return;
      queryRef.current = next;
      setQueryState(next);
      void load(next, 'silent');
    },
    [load],
  );
  const setFilter = useCallback((category: DocumentCategory | null) => setQuery({ category }), [setQuery]);

  // Names are searched by the server, once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setQuery({ search: searchText.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, setQuery]);

  const loadMore = useCallback(async () => {
    const current = state;
    if (current.status !== 'ready' || current.loadingMore || current.page >= current.totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await documentsApi.list({ ...queryParams(current.itemsQuery), page: current.page + 1, limit: PAGE_SIZE });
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
      setState((s) => ({ ...s, loadingMore: false, error: errorMessage(error, 'تعذر تحميل المزيد من المستندات') }));
    }
  }, [state]);

  /** Server-confirmed rename: the card shows the name the backend saved. */
  const rename = useCallback(async (id: string, name: string) => {
    const { document } = await documentsApi.update(id, { name });
    setState((s) => ({ ...s, items: s.items.map((item) => (item.id === id ? document : item)) }));
  }, []);

  /** Deletes on the server, then reloads the list and counts. */
  const remove = useCallback(
    async (id: string) => {
      await documentsApi.remove(id);
      await load(queryRef.current, 'silent');
    },
    [load],
  );

  return {
    ...state,
    filter: query.category,
    /** Name search the list shows; `searchText` is what is typed. */
    search: query.search,
    searchText,
    setSearchText,
    /** Items shown belong to another query than the selected one (it is loading). */
    switchingFilter: state.status === 'ready' && !sameQuery(state.itemsQuery, query),
    hasMore: state.page < state.totalPages,
    refresh,
    setFilter,
    loadMore,
    rename,
    remove,
  };
}

export type DocumentsController = ReturnType<typeof useDocuments>;

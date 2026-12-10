import { useCallback, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { documentsApi, type CustomerDocument, type DocumentCategory, type DocumentSummary } from '@/api/documents';

const PAGE_SIZE = 20;

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  summary: DocumentSummary | null;
  items: CustomerDocument[];
  /** Category the loaded items belong to (null = all). */
  itemsCategory: DocumentCategory | null;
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
  itemsCategory: null,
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
  const [filter, setFilterState] = useState<DocumentCategory | null>(null);
  const request = useRef(0);
  const filterRef = useRef<DocumentCategory | null>(null);

  const load = useCallback(async (category: DocumentCategory | null, mode: 'silent' | 'pull') => {
    const id = ++request.current;
    setState((s) => ({
      ...s,
      status: s.status === 'ready' ? 'ready' : 'loading',
      refreshing: mode === 'pull',
      error: null,
    }));
    try {
      const [page, summary] = await Promise.all([
        documentsApi.list({ ...(category && { category }), page: 1, limit: PAGE_SIZE }),
        documentsApi.summary(),
      ]);
      if (id !== request.current) return;
      setState({
        status: 'ready',
        summary,
        items: page.items,
        itemsCategory: category,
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
  const refresh = useCallback((mode: 'silent' | 'pull' = 'silent') => load(filterRef.current, mode), [load]);

  const setFilter = useCallback(
    (category: DocumentCategory | null) => {
      filterRef.current = category;
      setFilterState(category);
      void load(category, 'silent');
    },
    [load],
  );

  const loadMore = useCallback(async () => {
    const current = state;
    if (current.status !== 'ready' || current.loadingMore || current.page >= current.totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await documentsApi.list({ ...(current.itemsCategory && { category: current.itemsCategory }), page: current.page + 1, limit: PAGE_SIZE });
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
      await load(filterRef.current, 'silent');
    },
    [load],
  );

  return {
    ...state,
    filter,
    /** Items shown belong to another filter than the selected one (a category is loading). */
    switchingFilter: state.status === 'ready' && state.itemsCategory !== filter,
    hasMore: state.page < state.totalPages,
    refresh,
    setFilter,
    loadMore,
    rename,
    remove,
  };
}

export type DocumentsController = ReturnType<typeof useDocuments>;

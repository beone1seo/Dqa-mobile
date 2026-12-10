import { useFocusEffect } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

import { pagesApi, type LegalDocumentLink, type PageSummary } from '@/api/pages';

/**
 * The published pages (GET /api/pages) and the registration documents' titles / addresses
 * (GET /api/pages/legal/versions), shared by every screen that lists or links pages (side menu,
 * registration consent, generic page screen). Kept for the session and refreshed when a screen
 * using them gains focus, at most once every 60 s, so pages published from the Dashboard appear.
 */

type Snapshot<T> = { data: T | null; status: 'idle' | 'loading' | 'ready' | 'error' };

const STALE_MS = 60_000;

function createCache<T>(fetcher: () => Promise<T>) {
  let snapshot: Snapshot<T> = { data: null, status: 'idle' };
  let loadedAt = 0;
  let inFlight: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const emit = (next: Snapshot<T>) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    load: (force = false) => {
      if (inFlight || (!force && snapshot.data && Date.now() - loadedAt < STALE_MS)) return;
      if (!snapshot.data) emit({ ...snapshot, status: 'loading' });
      inFlight = fetcher()
        .then((data) => {
          loadedAt = Date.now();
          emit({ data, status: 'ready' });
        })
        .catch(() => emit({ data: snapshot.data, status: snapshot.data ? 'ready' : 'error' }))
        .finally(() => {
          inFlight = null;
        });
    },
  };
}

const pagesCache = createCache<PageSummary[]>(pagesApi.list);
const legalCache = createCache<LegalDocumentLink[]>(() => pagesApi.legal().then((result) => result.documents));

function useCache<T>(cache: ReturnType<typeof createCache<T>>) {
  const snapshot = useSyncExternalStore(cache.subscribe, cache.getSnapshot);
  useFocusEffect(
    useCallback(() => {
      cache.load();
    }, [cache]),
  );
  return { ...snapshot, retry: useCallback(() => cache.load(true), [cache]) };
}

/** Published pages, Dashboard order. */
export const usePublicPages = () => useCache(pagesCache);

/** Titles and addresses of the registration documents (terms, privacy). */
export const useLegalDocuments = () => useCache(legalCache);

/** Published pages added in the Dashboard and marked "show in menus". */
export function useMenuPages(): PageSummary[] {
  const { data } = usePublicPages();
  return (data ?? []).filter((page) => page.showInMenu && !page.system);
}

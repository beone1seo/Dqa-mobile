import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { isApiClientError } from '@/api';
import { contactApi, type ContactInfo } from '@/api/contact';
import { getHealthCheckFlow, getServiceTree, type HealthCheckFlow, type ServiceNode } from '@/api/catalog';

/**
 * Backend-driven services catalogue, health check and contact details (Dashboard: "بيانات
 * التواصل"), shared by Home, the services screens, the health check and the contact screen. Fetched once, kept in memory, and refreshed when stale (the app returns to
 * the foreground or a screen mounts after STALE_MS), so Admin Dashboard edits reach the app
 * without a release. There is no bundled fallback catalogue: on failure the screens show an
 * error with a retry.
 */

const STALE_MS = 60_000;

export type ResourceStatus = 'idle' | 'loading' | 'success' | 'error';

type Resource<T> = { data: T | null; status: ResourceStatus; error: string | null; fetchedAt: number };

type CatalogState = {
  services: Resource<ServiceNode[]>;
  healthCheck: Resource<HealthCheckFlow>;
  contact: Resource<ContactInfo>;
};

const empty = <T>(): Resource<T> => ({ data: null, status: 'idle', error: null, fetchedAt: 0 });

const useCatalogStore = create<CatalogState>(() => ({ services: empty(), healthCheck: empty(), contact: empty() }));

const loaders = {
  services: async () => (await getServiceTree()).services,
  healthCheck: () => getHealthCheckFlow(),
  contact: () => contactApi.info(),
} as const;

type Key = keyof CatalogState;
const inFlight: Partial<Record<Key, Promise<void>>> = {};

function errorMessage(error: unknown): string {
  return isApiClientError(error) ? error.message : 'تعذر تحميل البيانات، حاول مرة أخرى';
}

/** Fetches a resource (deduplicated). Keeps showing the last data while refreshing in the background. */
function load(key: Key, force = false): Promise<void> {
  const current = useCatalogStore.getState()[key];
  if (!force && current.status === 'success' && Date.now() - current.fetchedAt < STALE_MS) return Promise.resolve();
  const running = inFlight[key];
  if (running) return running;

  if (!current.data) useCatalogStore.setState({ [key]: { ...current, status: 'loading', error: null } } as Partial<CatalogState>);
  const request = (loaders[key]() as Promise<never>)
    .then((data) => {
      useCatalogStore.setState({ [key]: { data, status: 'success', error: null, fetchedAt: Date.now() } } as Partial<CatalogState>);
    })
    .catch((error: unknown) => {
      const latest = useCatalogStore.getState()[key];
      // A failed background refresh keeps the content already on screen.
      useCatalogStore.setState({
        [key]: latest.data ? { ...latest, error: null } : { ...latest, status: 'error', error: errorMessage(error) },
      } as Partial<CatalogState>);
    })
    .finally(() => {
      delete inFlight[key];
    });
  inFlight[key] = request;
  return request;
}

// Coming back to the app refreshes whatever was already loaded (if stale).
let appStateSubscribed = false;
function subscribeAppState() {
  if (appStateSubscribed) return;
  appStateSubscribed = true;
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    const { services, healthCheck, contact } = useCatalogStore.getState();
    if (services.status !== 'idle') void load('services');
    if (healthCheck.status !== 'idle') void load('healthCheck');
    if (contact.status !== 'idle') void load('contact');
  });
}

function useResource<K extends Key>(key: K) {
  const resource = useCatalogStore((state) => state[key]) as CatalogState[K];
  useEffect(() => {
    subscribeAppState();
    void load(key);
  }, [key]);
  const retry = useCallback(() => void load(key, true), [key]);
  return {
    data: resource.data as CatalogState[K]['data'],
    status: resource.status === 'idle' ? ('loading' as const) : resource.status,
    error: resource.error,
    retry,
  };
}

/** Active service tree (main services and their sub-services at every depth). */
export const useServiceTree = () => useResource('services');

/** Published quick health check flow. */
export const useHealthCheckFlow = () => useResource('healthCheck');

/** Visible contact details, social links and the subjects of the contact form. */
export const useContactInfo = () => useResource('contact');

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { isApiClientError } from '@/api';
import { notificationsApi, type InboxNotification } from '@/api/notifications';
import { useAuth } from '@/context/auth-context';
import { startInboxStream } from '@/features/notifications/inbox-stream';

const PAGE_SIZE = 20;

type InboxStatus = 'idle' | 'loading' | 'ready' | 'error';

type InboxState = {
  status: InboxStatus;
  items: InboxNotification[];
  nextCursor: string | null;
  unreadCount: number;
  loadingMore: boolean;
  /** Account-wide push preference from the backend; null until known (or signed out). */
  pushEnabled: boolean | null;
  /** Notification that just arrived while the app is open (shown as a toast). */
  arrived: InboxNotification | null;
};

type InboxContextValue = InboxState & {
  /** True when signed in: guests have no inbox. */
  available: boolean;
  /** Ids (or 'all:read' / 'all:delete') with an action in flight. */
  pending: ReadonlySet<string>;
  actionError: string | null;
  clearActionError: () => void;
  dismissArrived: () => void;
  reload: () => Promise<void>;
  loadMore: () => Promise<void>;
  markRead: (id: string) => Promise<InboxNotification | null>;
  markAllRead: () => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  removeAll: () => Promise<boolean>;
  /** Updates the account-wide push preference (shared with the website). Throws on failure. */
  setPushPreference: (enabled: boolean) => Promise<boolean>;
};

const EMPTY: InboxState = { status: 'idle', items: [], nextCursor: null, unreadCount: 0, loadingMore: false, pushEnabled: null, arrived: null };

/** The API client's messages are user-facing Arabic for every kind (server reply, network, timeout). */
const messageOf = (error: unknown, fallback: string) => (isApiClientError(error) && error.kind !== 'canceled' ? error.message : fallback);

type StreamData = {
  kind?: string;
  unreadCount?: number;
  ids?: string[];
  notification?: InboxNotification;
  pushEnabled?: boolean;
};

const InboxContext = createContext<InboxContextValue | null>(null);

/**
 * In-app notification inbox of the signed-in user (mobile).
 *
 *  - Independent of the OS push permission: it reads the backend inbox, so notifications created
 *    while push was off or the app was closed are always there.
 *  - Every action is performed by the backend first; the state follows its answer.
 *  - Real-time: changes made on the website or another device arrive over the inbox stream while
 *    the app is in the foreground; returning to the foreground re-syncs the list and the badge.
 */
export function InboxProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const [state, setState] = useState<InboxState>(() => (signedIn ? { ...EMPTY, status: 'loading' } : EMPTY));
  const [stateFor, setStateFor] = useState(signedIn);
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const generation = useRef(0);

  // Session changed: reset while rendering, so a previous account's inbox is never shown.
  if (stateFor !== signedIn) {
    setStateFor(signedIn);
    setState(signedIn ? { ...EMPTY, status: 'loading' } : EMPTY);
    setActionError(null);
  }

  const patch = useCallback(
    (update: Partial<InboxState> | ((current: InboxState) => Partial<InboxState>)) =>
      setState((current) => ({ ...current, ...(typeof update === 'function' ? update(current) : update) })),
    [],
  );

  const loadFirstPage = useCallback(() => {
    const run = generation.current;
    return notificationsApi.list({ limit: PAGE_SIZE }).then(
      (page) => {
        if (run === generation.current) patch({ status: 'ready', items: page.items, nextCursor: page.nextCursor, unreadCount: page.unreadCount });
      },
      () => {
        if (run === generation.current) patch((current) => ({ status: current.status === 'ready' ? 'ready' : 'error' }));
      },
    );
  }, [patch]);

  const onStreamEvent = useCallback(
    (name: string, data: StreamData, firstReady: { current: boolean }) => {
      if (name === 'ready') {
        patch({ ...(typeof data.unreadCount === 'number' && { unreadCount: data.unreadCount }), ...(typeof data.pushEnabled === 'boolean' && { pushEnabled: data.pushEnabled }) });
        if (!firstReady.current) void loadFirstPage();
        firstReady.current = false;
        return;
      }
      if (name !== 'inbox') return;
      const unread = typeof data.unreadCount === 'number' ? { unreadCount: data.unreadCount } : {};
      switch (data.kind) {
        case 'created':
          if (!data.notification) return;
          patch((current) => ({
            ...unread,
            arrived: data.notification,
            items: current.items.some((item) => item.id === data.notification!.id) ? current.items : [data.notification!, ...current.items],
          }));
          return;
        case 'read':
          // Read on another device: its toast goes too.
          patch((current) => ({
            ...unread,
            arrived: current.arrived && data.ids?.includes(current.arrived.id) ? null : current.arrived,
            items: current.items.map((item) => (data.ids?.includes(item.id) ? { ...item, read: true } : item)),
          }));
          return;
        case 'read_all':
          patch((current) => ({ unreadCount: 0, items: current.items.map((item) => ({ ...item, read: true })) }));
          return;
        case 'deleted':
          patch((current) => ({ ...unread, items: current.items.filter((item) => !data.ids?.includes(item.id)) }));
          return;
        case 'deleted_all':
          patch({ unreadCount: 0, items: [], nextCursor: null });
          return;
        case 'preferences':
          if (typeof data.pushEnabled === 'boolean') patch({ pushEnabled: data.pushEnabled });
          return;
        default:
          return;
      }
    },
    [patch, loadFirstPage],
  );

  useEffect(() => {
    generation.current += 1;
    if (!signedIn) return undefined;
    void loadFirstPage();
    notificationsApi.preferences().then(
      (preferences) => patch({ pushEnabled: preferences.pushEnabled }),
      () => undefined,
    );

    let stop: (() => void) | null = null;
    // The initial list was just fetched: only later `ready` events (reconnections) re-fetch it.
    const firstReady = { current: true };
    const connect = () => {
      stop?.();
      stop = startInboxStream(({ name, data }) => onStreamEvent(name, data as StreamData, firstReady));
    };
    connect();

    // Background: the OS may drop the connection; close it and re-sync when the app comes back.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        firstReady.current = false;
        connect();
      } else if (next === 'background') {
        stop?.();
        stop = null;
      }
    });
    return () => {
      stop?.();
      subscription.remove();
    };
  }, [signedIn, loadFirstPage, onStreamEvent, patch]);

  const withPending = useCallback(async <T,>(key: string, task: () => Promise<T>, failure: string): Promise<T | null> => {
    setActionError(null);
    setPending((current) => new Set(current).add(key));
    try {
      return await task();
    } catch (error) {
      setActionError(messageOf(error, failure));
      return null;
    } finally {
      setPending((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!state.nextCursor || state.loadingMore) return;
    patch({ loadingMore: true });
    try {
      const page = await notificationsApi.list({ cursor: state.nextCursor, limit: PAGE_SIZE });
      patch((current) => {
        const known = new Set(current.items.map((item) => item.id));
        return { items: [...current.items, ...page.items.filter((item) => !known.has(item.id))], nextCursor: page.nextCursor, unreadCount: page.unreadCount };
      });
    } catch (error) {
      setActionError(messageOf(error, 'تعذر تحميل المزيد من الإشعارات'));
    } finally {
      patch({ loadingMore: false });
    }
  }, [state.nextCursor, state.loadingMore, patch]);

  const markRead = useCallback(
    (id: string) =>
      withPending(
        id,
        async () => {
          const result = await notificationsApi.markRead(id);
          patch((current) => ({ unreadCount: result.unreadCount, items: current.items.map((item) => (item.id === id ? result.notification : item)) }));
          return result.notification;
        },
        'تعذر تحديد الإشعار كمقروء، حاول مرة أخرى',
      ),
    [withPending, patch],
  );

  const markAllRead = useCallback(
    async () =>
      (await withPending(
        'all:read',
        async () => {
          await notificationsApi.markAllRead();
          patch((current) => ({ unreadCount: 0, items: current.items.map((item) => ({ ...item, read: true })) }));
          return true;
        },
        'تعذر تحديد كل الإشعارات كمقروءة، حاول مرة أخرى',
      )) ?? false,
    [withPending, patch],
  );

  const remove = useCallback(
    async (id: string) =>
      (await withPending(
        id,
        async () => {
          const result = await notificationsApi.deleteOne(id);
          patch((current) => ({ unreadCount: result.unreadCount, items: current.items.filter((item) => item.id !== id) }));
          return true;
        },
        'تعذر حذف الإشعار، حاول مرة أخرى',
      )) ?? false,
    [withPending, patch],
  );

  const removeAll = useCallback(
    async () =>
      (await withPending(
        'all:delete',
        async () => {
          await notificationsApi.deleteAll();
          patch({ unreadCount: 0, items: [], nextCursor: null });
          return true;
        },
        'تعذر حذف الإشعارات، حاول مرة أخرى',
      )) ?? false,
    [withPending, patch],
  );

  const dismissArrived = useCallback(() => patch({ arrived: null }), [patch]);

  const setPushPreference = useCallback(
    async (enabled: boolean) => {
      const result = await notificationsApi.updatePreferences(enabled);
      patch({ pushEnabled: result.pushEnabled });
      return result.pushEnabled;
    },
    [patch],
  );

  const value = useMemo<InboxContextValue>(
    () => ({
      ...state,
      available: signedIn,
      pending,
      actionError,
      clearActionError: () => setActionError(null),
      dismissArrived,
      reload: loadFirstPage,
      loadMore,
      markRead,
      markAllRead,
      remove,
      removeAll,
      setPushPreference,
    }),
    [state, signedIn, pending, actionError, dismissArrived, loadFirstPage, loadMore, markRead, markAllRead, remove, removeAll, setPushPreference],
  );

  return <InboxContext value={value}>{children}</InboxContext>;
}

export function useInbox(): InboxContextValue {
  const value = use(InboxContext);
  if (!value) throw new Error('useInbox must be used inside <InboxProvider>');
  return value;
}

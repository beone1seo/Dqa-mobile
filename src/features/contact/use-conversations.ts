import { useCallback, useRef, useState } from 'react';

import { contactApi, type Conversation, type ConversationSummary } from '@/api/contact';
import { errorMessage } from '@/features/documents/use-documents';

const PAGE_SIZE = 20;

type ListState = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  items: ConversationSummary[];
  page: number;
  totalPages: number;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
};

const INITIAL: ListState = { status: 'loading', items: [], page: 1, totalPages: 1, refreshing: false, loadingMore: false, error: null };

/** The signed-in customer's conversations with DQA, newest activity first (same behaviour as the review requests list). */
export function useConversations() {
  const [state, setState] = useState<ListState>(INITIAL);
  const request = useRef(0);

  const refresh = useCallback(async (mode: 'silent' | 'pull' = 'silent') => {
    const id = ++request.current;
    setState((s) => ({ ...s, refreshing: mode === 'pull', loadingMore: false, error: null }));
    try {
      const { items, page, totalPages } = await contactApi.list({ page: 1, limit: PAGE_SIZE });
      if (id === request.current) setState({ status: 'ready', items, page, totalPages, refreshing: false, loadingMore: false, error: null });
    } catch (error) {
      if (id !== request.current) return;
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', refreshing: false, error: errorMessage(error, 'تعذر تحميل رسائلك، حاول مرة أخرى') }));
    }
  }, []);

  const { status, loadingMore, page, totalPages } = state;
  const loadMore = useCallback(async () => {
    if (status !== 'ready' || loadingMore || page >= totalPages) return;
    const id = request.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await contactApi.list({ page: page + 1, limit: PAGE_SIZE });
      if (id !== request.current) return;
      setState((s) => {
        const known = new Set(s.items.map((item) => item.id));
        return { ...s, items: [...s.items, ...next.items.filter((item) => !known.has(item.id))], page: next.page, totalPages: next.totalPages, loadingMore: false };
      });
    } catch {
      // Scrolling again retries.
      if (id === request.current) setState((s) => ({ ...s, loadingMore: false }));
    }
  }, [status, loadingMore, page, totalPages]);

  return { ...state, refresh, loadMore };
}

type DetailState = { status: 'loading' | 'ready' | 'error'; conversation: Conversation | null; refreshing: boolean; error: string | null };

/** One conversation; `replace` puts the answer of a sent reply (the whole conversation) on screen. */
export function useConversation(id: string) {
  const [state, setState] = useState<DetailState>({ status: 'loading', conversation: null, refreshing: false, error: null });
  const request = useRef(0);

  const refresh = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const current = ++request.current;
      setState((s) => ({ ...s, refreshing: mode === 'pull', error: null }));
      try {
        const { message } = await contactApi.get(id);
        if (current === request.current) setState({ status: 'ready', conversation: message, refreshing: false, error: null });
      } catch (error) {
        if (current !== request.current) return;
        setState((s) => ({ ...s, status: s.conversation ? 'ready' : 'error', refreshing: false, error: errorMessage(error, 'تعذر تحميل المحادثة، حاول مرة أخرى') }));
      }
    },
    [id],
  );

  const replace = useCallback((conversation: Conversation) => {
    ++request.current;
    setState({ status: 'ready', conversation, refreshing: false, error: null });
  }, []);

  return { ...state, refresh, replace };
}

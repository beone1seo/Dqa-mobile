import { useCallback, useRef, useState } from 'react';

import { reviewsApi, type ReviewRequestDetail } from '@/api/reviews';
import { errorMessage } from '@/features/documents/use-documents';

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'loading' | 'ready' | 'error';
  detail: ReviewRequestDetail | null;
  refreshing: boolean;
  error: string | null;
};

/**
 * One review request of the signed-in customer (GET /api/review-requests/:id). Every customer
 * action answers the full request: `replace` puts that answer on screen as is (no local merging).
 */
export function useReviewRequest(id: string) {
  const [state, setState] = useState<State>({ status: 'loading', detail: null, refreshing: false, error: null });
  const request = useRef(0);

  const refresh = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const current = ++request.current;
      setState((s) => ({ ...s, refreshing: mode === 'pull', error: null }));
      try {
        const detail = await reviewsApi.get(id);
        if (current !== request.current) return;
        setState({ status: 'ready', detail, refreshing: false, error: null });
      } catch (error) {
        if (current !== request.current) return;
        const message = errorMessage(error, 'تعذر تحميل الطلب، حاول مرة أخرى');
        setState((s) => ({ ...s, status: s.detail ? 'ready' : 'error', refreshing: false, error: message }));
      }
    },
    [id],
  );

  const replace = useCallback((detail: ReviewRequestDetail) => {
    ++request.current;
    setState({ status: 'ready', detail, refreshing: false, error: null });
  }, []);

  return { ...state, refresh, replace };
}

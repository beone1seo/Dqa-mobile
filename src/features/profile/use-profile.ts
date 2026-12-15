import { useCallback, useRef, useState } from 'react';

import { isApiClientError } from '@/api';
import { profileApi, type ProfileData } from '@/api/profile';
import { useAuth } from '@/context/auth-context';

type State = {
  /** First load only: `loading` shows the skeleton, `error` the retry state. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  data: ProfileData | null;
  refreshing: boolean;
  error: string | null;
};

export function useProfile() {
  const { updateUser } = useAuth();
  const [state, setState] = useState<State>({ status: 'idle', data: null, refreshing: false, error: null });
  const request = useRef(0);

  const refresh = useCallback(
    async (mode: 'silent' | 'pull' = 'silent') => {
      const id = ++request.current;
      setState((s) => ({ ...s, status: s.data ? 'ready' : 'loading', refreshing: mode === 'pull', error: null }));
      try {
        const data = await profileApi.get();
        if (id !== request.current) return;
        setState({ status: 'ready', data, refreshing: false, error: null });
        updateUser(data.user);
      } catch (error) {
        if (id !== request.current) return;
        const message = isApiClientError(error) ? error.message : 'تعذر تحميل بياناتك، حاول مرة أخرى';
        setState((s) => ({ ...s, status: s.data ? 'ready' : 'error', refreshing: false, error: message }));
      }
    },
    [updateUser],
  );

  return { ...state, refresh };
}

let pendingNotice: string | null = null;

export function announceProfileSaved(message: string): void {
  pendingNotice = message;
}

export function takeProfileNotice(): string | null {
  const message = pendingNotice;
  pendingNotice = null;
  return message;
}

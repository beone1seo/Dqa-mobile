import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readOnboardingCompleted, writeOnboardingCompleted } from '@/features/onboarding/onboarding-storage';

export type OnboardingStatus = 'loading' | 'pending' | 'completed';

type OnboardingContextValue = {
  status: OnboardingStatus;
  /** Marks onboarding as finished and persists it. */
  complete: () => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<OnboardingStatus>('loading');

  useEffect(() => {
    let active = true;
    readOnboardingCompleted().then((completed) => {
      if (active) setStatus(completed ? 'completed' : 'pending');
    });
    return () => {
      active = false;
    };
  }, []);

  const complete = useCallback(() => {
    setStatus('completed');
    void writeOnboardingCompleted();
  }, []);

  const value = useMemo(() => ({ status, complete }), [status, complete]);
  return <OnboardingContext value={value}>{children}</OnboardingContext>;
}

export function useOnboarding(): OnboardingContextValue {
  const value = use(OnboardingContext);
  if (!value) throw new Error('useOnboarding must be used inside <OnboardingProvider>');
  return value;
}

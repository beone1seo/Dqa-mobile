import { useEffect } from 'react';
import { AppState, type NativeEventSubscription } from 'react-native';

import { usePushNotifications } from '@/context/push-notifications-context';

export function OnboardingPermissionRequest({ active }: { active: boolean }) {
  const { requestDuringOnboarding } = usePushNotifications();

  useEffect(() => {
    if (!active) return undefined;
    if (AppState.currentState === 'active') {
      void requestDuringOnboarding();
      return undefined;
    }
    let subscription: NativeEventSubscription | null = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription?.remove();
      subscription = null;
      void requestDuringOnboarding();
    });
    return () => subscription?.remove();
  }, [active, requestDuringOnboarding]);

  return null;
}

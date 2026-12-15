import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { appIconApi } from '@/api/app-icon';

import { applyAppIcon, canSwitchAppIcon, currentAppIcon, isAppIcon, type AppIcon } from '../../../modules/dqa-app-icon';

/** Last icon the backend asked for (applies even when the next start is offline). */
export const WANTED_ICON_KEY = 'dqa.appIcon.wanted.v1';

export function useSeasonalAppIcon(): void {
  const wanted = useRef<AppIcon | null>(null);

  useEffect(() => {
    if (!canSwitchAppIcon()) return undefined;
    let alive = true;

    const remember = (icon: AppIcon) => {
      wanted.current = icon;
      void AsyncStorage.setItem(WANTED_ICON_KEY, icon).catch(() => undefined);
    };
    const refresh = () =>
      appIconApi
        .get()
        .then(({ icon }) => {
          if (alive && isAppIcon(icon)) remember(icon);
        })
        .catch(() => undefined); // offline: the remembered choice stays

    void AsyncStorage.getItem(WANTED_ICON_KEY)
      .then((stored) => {
        if (alive && wanted.current === null && isAppIcon(stored)) wanted.current = stored;
      })
      .catch(() => undefined);
    void refresh();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh();
        return;
      }
      if (state !== 'background') return;
      const icon = wanted.current;
      if (icon && currentAppIcon() !== icon) applyAppIcon(icon);
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
}

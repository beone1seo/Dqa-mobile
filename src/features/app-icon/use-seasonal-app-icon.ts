import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { appIconApi } from '@/api/app-icon';

import {
  applyAppIcon,
  applyAppIconIos,
  canSwitchAppIcon,
  canSwitchAppIconIos,
  currentAppIcon,
  currentAppIconIos,
  isAppIcon,
  type AppIcon,
} from '../../../modules/dqa-app-icon';

/** Last icon the backend asked for (applies even when the next start is offline). */
export const WANTED_ICON_KEY = 'dqa.appIcon.wanted.v1';

/** iOS: pause after the app becomes active before the change (and its system alert). */
const IOS_APPLY_DELAY_MS = 1500;

/**
 * Seasonal launcher icon chosen in the Dashboard (GET /api/app-icon).
 * Android: applied while the app is in the background (activity-aliases).
 * iOS: applied while the app is active, once `iosReady` (onboarding done, in the app, splash gone),
 * because iOS refuses the change in the background and shows its own confirmation alert.
 */
export function useSeasonalAppIcon(iosReady = false): void {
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

  useEffect(() => {
    if (Platform.OS !== 'ios' || !iosReady) return undefined;
    let alive = true;
    let running = false;
    // An icon iOS refused in this run is not asked again until the next launch.
    let refused: AppIcon | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const wantedIcon = async (): Promise<AppIcon | null> => {
      try {
        const { icon } = await appIconApi.get();
        if (isAppIcon(icon)) {
          void AsyncStorage.setItem(WANTED_ICON_KEY, icon).catch(() => undefined);
          return icon;
        }
      } catch {
        // offline: the remembered choice is used
      }
      const stored = await AsyncStorage.getItem(WANTED_ICON_KEY).catch(() => null);
      return isAppIcon(stored) ? stored : null;
    };

    const sync = async () => {
      if (running || !alive || AppState.currentState !== 'active') return;
      running = true;
      try {
        if (!(await canSwitchAppIconIos())) return;
        const icon = await wantedIcon();
        if (!alive || !icon || icon === refused || AppState.currentState !== 'active') return;
        if ((await currentAppIconIos()) === icon) return;
        try {
          await applyAppIconIos(icon);
        } catch (error) {
          refused = icon;
          if (__DEV__) console.warn('[app-icon] iOS refused the icon change:', (error as Error)?.message);
        }
      } finally {
        running = false;
      }
    };

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void sync(), IOS_APPLY_DELAY_MS);
    };

    schedule();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') schedule();
      else clearTimeout(timer);
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [iosReady]);
}

import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/** Launcher icons packaged in the app (keys shared with the backend, GET /api/app-icon). */
export const APP_ICONS = ['default', 'ramadan', 'eid'] as const;
export type AppIcon = (typeof APP_ICONS)[number];

type NativeAppIcon = {
  isSupported(): boolean;
  getIcon(): string;
  setIcon(icon: string): boolean;
};

// Android only: iOS / web builds (and Expo Go) have no native module, every call is then a no-op.
const native = Platform.OS === 'android' ? requireOptionalNativeModule<NativeAppIcon>('DqaAppIcon') : null;

export const isAppIcon = (value: unknown): value is AppIcon => typeof value === 'string' && (APP_ICONS as readonly string[]).includes(value);

/** True when this build can switch its launcher icon. */
export function canSwitchAppIcon(): boolean {
  try {
    return Boolean(native?.isSupported());
  } catch {
    return false;
  }
}

/** The icon the launcher shows now, or null when switching is not available. */
export function currentAppIcon(): AppIcon | null {
  if (!canSwitchAppIcon()) return null;
  const icon = native!.getIcon();
  return isAppIcon(icon) ? icon : null;
}

/** Shows `icon` in the launcher; true when it changed. Call only while the app is in the background. */
export function applyAppIcon(icon: AppIcon): boolean {
  if (!canSwitchAppIcon()) return false;
  try {
    return native!.setIcon(icon);
  } catch {
    return false;
  }
}

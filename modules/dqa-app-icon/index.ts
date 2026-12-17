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

// Android: activity-aliases (synchronous). iOS has its own asynchronous functions below; web and
// Expo Go have no native module, every call is then a no-op.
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

// iOS (DqaAppIconModule.swift): the same functions, asynchronous (UIKit runs them on the main thread).
type NativeAppIconIos = {
  isSupported(): Promise<boolean>;
  getIcon(): Promise<string>;
  setIcon(icon: string): Promise<boolean>;
};

const nativeIos = Platform.OS === 'ios' ? requireOptionalNativeModule<NativeAppIconIos>('DqaAppIcon') : null;

/** iOS: true when this build can switch its home screen icon (false in Expo Go). */
export async function canSwitchAppIconIos(): Promise<boolean> {
  try {
    return Boolean(await nativeIos?.isSupported());
  } catch {
    return false;
  }
}

/** iOS: the icon shown now, or null when switching is not available. */
export async function currentAppIconIos(): Promise<AppIcon | null> {
  if (!nativeIos) return null;
  try {
    const icon = await nativeIos.getIcon();
    return isAppIcon(icon) ? icon : null;
  } catch {
    return null;
  }
}

/**
 * iOS: shows `icon` on the home screen; true when it changed. Only while the app is active: iOS
 * then shows its own "You have changed the icon" alert. Rejects when iOS refused the change.
 */
export async function applyAppIconIos(icon: AppIcon): Promise<boolean> {
  if (!nativeIos) return false;
  return nativeIos.setIcon(icon);
}

import { router } from 'expo-router';

/**
 * Where the password recovery runs: from Login ("login") or, signed in, from "تغيير كلمة المرور"
 * ("account"). The same screens, endpoints, codes and rules; only the addresses differ, because the
 * login screens are available to signed-out users only (root navigator guards).
 */
export type RecoveryFlow = 'login' | 'account';

export const RECOVERY_ROUTES = {
  login: { forgot: '/forgot-password', otp: '/verify-reset-otp', reset: '/reset-password' },
  account: { forgot: '/profile/forgot-password', otp: '/profile/verify-reset-otp', reset: '/profile/reset-password' },
} as const;

/** Leaves the recovery of a signed-in user, back to "تغيير كلمة المرور". */
export const backToChangePassword = () => router.dismissTo('/profile/change-password');
export const BACK_TO_CHANGE_PASSWORD = 'العودة إلى تغيير كلمة المرور';

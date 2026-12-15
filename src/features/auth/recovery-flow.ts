import { router } from 'expo-router';

export type RecoveryFlow = 'login' | 'account';

export const RECOVERY_ROUTES = {
  login: { forgot: '/forgot-password', otp: '/verify-reset-otp', reset: '/reset-password' },
  account: { forgot: '/profile/forgot-password', otp: '/profile/verify-reset-otp', reset: '/profile/reset-password' },
} as const;

/** Leaves the recovery of a signed-in user, back to "تغيير كلمة المرور". */
export const backToChangePassword = () => router.dismissTo('/profile/change-password');
export const BACK_TO_CHANGE_PASSWORD = 'العودة إلى تغيير كلمة المرور';

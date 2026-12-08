import { api } from '../client';
import type { OtpTimers } from './types';

/** Password recovery: request a code, re-send it, verify it, then set the new password. */
export const forgotPassword = (email: string) => api.post<OtpTimers & { maskedEmail: string }>('/auth/forgot-password', { email });

export const resendResetOtp = (email: string) => api.post<OtpTimers & { maskedEmail: string }>('/auth/resend-reset-otp', { email });

/** Returns a single-use reset authorization. */
export const verifyResetOtp = (email: string, otp: string) =>
  api.post<{ resetToken: string; expiresInSeconds: number }>('/auth/verify-reset-otp', { email, otp });

export const resetPassword = (resetToken: string, newPassword: string, confirmNewPassword: string) =>
  api.post<null>('/auth/reset-password', { resetToken, newPassword, confirmNewPassword });

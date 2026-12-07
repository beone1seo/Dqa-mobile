import { api } from '@/api';

import type { AnnualTransactionVolume } from './validation';

/** Thin, typed wrappers around the backend /api/auth endpoints (shared with the website). */

export interface User {
  id: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  email: string;
  phone: string;
  annualTransactionVolume: AnnualTransactionVolume | null;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

/** Native clients receive `tokens`; web clients get HttpOnly cookies instead. */
export interface SessionPayload {
  user: User;
  tokens?: SessionTokens;
}

export interface OtpTimers {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export interface VerificationTicket extends OtpTimers {
  email: string;
  maskedEmail: string;
  verificationToken: string;
}

export interface RegisterBody {
  firstName: string;
  secondName: string;
  thirdName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  annualTransactionVolume?: AnnualTransactionVolume;
  /** Explicit acceptance of the Terms of Use and Privacy Policy versions displayed by the app. */
  legalConsent: { accepted: true; termsVersion: string; privacyVersion: string };
}

export const authApi = {
  register: (body: RegisterBody) => api.post<VerificationTicket>('/auth/register', body),
  verifyEmail: (verificationToken: string, otp: string) =>
    api.post<SessionPayload>('/auth/verify-email', { verificationToken, otp }),
  resendVerification: (verificationToken: string) =>
    api.post<Omit<VerificationTicket, 'verificationToken'>>('/auth/resend-verification', { verificationToken }),
  verificationStatus: (verificationToken: string) =>
    api.post<OtpTimers & { email: string; maskedEmail: string; isEmailVerified: boolean }>('/auth/verification-status', { verificationToken }),

  login: (identifier: string, password: string) => api.post<SessionPayload>('/auth/login', { identifier, password }),
  refresh: (refreshToken?: string) => api.post<SessionPayload>('/auth/refresh', refreshToken ? { refreshToken } : {}),
  logout: (refreshToken?: string) => api.post<null>('/auth/logout', refreshToken ? { refreshToken } : {}),
  me: () => api.get<{ user: User }>('/auth/me'),

  forgotPassword: (email: string) => api.post<OtpTimers & { maskedEmail: string }>('/auth/forgot-password', { email }),
  resendResetOtp: (email: string) => api.post<OtpTimers & { maskedEmail: string }>('/auth/resend-reset-otp', { email }),
  verifyResetOtp: (email: string, otp: string) =>
    api.post<{ resetToken: string; expiresInSeconds: number }>('/auth/verify-reset-otp', { email, otp }),
  resetPassword: (resetToken: string, newPassword: string, confirmNewPassword: string) =>
    api.post<null>('/auth/reset-password', { resetToken, newPassword, confirmNewPassword }),

  /** For the future Change Password screen (requires a signed-in session). */
  changePassword: (currentPassword: string, newPassword: string, confirmNewPassword: string) =>
    api.post<{ revokedSessions: number }>('/auth/change-password', { currentPassword, newPassword, confirmNewPassword }),
};

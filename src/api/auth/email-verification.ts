import { api } from '../client';
import type { OtpTimers, SessionPayload, VerificationTicket } from './types';

/** Email verification OTP (after registration, or login to an unverified account). */
export const verifyEmail = (verificationToken: string, otp: string) =>
  api.post<SessionPayload>('/auth/verify-email', { verificationToken, otp });

export const resendVerification = (verificationToken: string) =>
  api.post<Omit<VerificationTicket, 'verificationToken'>>('/auth/resend-verification', { verificationToken });

export const getVerificationStatus = (verificationToken: string) =>
  api.post<OtpTimers & { email: string; maskedEmail: string; isEmailVerified: boolean }>('/auth/verification-status', { verificationToken });

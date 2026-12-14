import type { AnnualTransactionVolume } from '@/features/auth/validation';

/** Request / response contracts of the backend /api/auth endpoints (same as the website). */

export interface User {
  id: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  email: string;
  phone: string;
  annualTransactionVolume: AnnualTransactionVolume | null;
  isEmailVerified: boolean;
  /** `admin` accounts are managed on the server (they cannot be deleted from the app). */
  role?: 'user' | 'admin';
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

/**
 * Backend /api/auth endpoints (the same API and payloads the website uses), one module per
 * operation, plus their request / response types.
 */
import { changePassword } from './change-password';
import { deleteAccount } from './delete-account';
import { getVerificationStatus, resendVerification, verifyEmail } from './email-verification';
import { login } from './login';
import { logout } from './logout';
import { forgotPassword, resendResetOtp, resetPassword, verifyResetOtp } from './password-recovery';
import { register } from './register';
import { getCurrentUser, refreshSession } from './session';

export type * from './types';

export const authApi = {
  register,
  verifyEmail,
  resendVerification,
  verificationStatus: getVerificationStatus,
  login,
  refresh: refreshSession,
  logout,
  me: getCurrentUser,
  forgotPassword,
  resendResetOtp,
  verifyResetOtp,
  resetPassword,
  changePassword,
  deleteAccount,
};

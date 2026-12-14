import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { isApiClientError, setAuthTokenProvider, setSessionRefresher, setUnauthorizedHandler } from '@/api';

import { authApi, type OtpTimers, type RegisterBody, type SessionPayload, type User, type VerificationTicket } from '@/api/auth';
import { readGuestMode, writeGuestMode } from '@/features/auth/guest-storage';
import { tokenStorage } from '@/features/auth/token-storage';
import { normalizeEmail } from '@/features/auth/validation';
import { clearDocumentCache } from '@/features/documents/document-files';
import { clearAllDrafts } from '@/features/questionnaire/draft';
import { clearReviewFileCache } from '@/features/reviews/review-files';

/**
 * Session states:
 *  - loading:       restoring the previous session at launch
 *  - signedOut:     no session; the auth screens are shown
 *  - guest:         browsing without an account (no token, no permissions)
 *  - authenticated: signed in with a server session
 */
export type AuthStatus = 'loading' | 'signedOut' | 'guest' | 'authenticated';

/** Pending email verification (after registration, or login to an unverified account). */
export type PendingVerification = Omit<VerificationTicket, 'email'> & { email: string; issuedAt: number };

/** Password recovery progress. The reset token lives in memory only and is single-use. */
export type RecoveryState = {
  email: string;
  maskedEmail: string;
  timers: OtpTimers & { issuedAt: number };
  resetToken: string | null;
  completed: boolean;
};

export type LoginOutcome = 'signedIn' | 'verificationRequired';

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  verification: PendingVerification | null;
  recovery: RecoveryState | null;

  login: (identifier: string, password: string) => Promise<LoginOutcome>;
  register: (body: RegisterBody) => Promise<void>;
  verifyEmail: (otp: string) => Promise<void>;
  resendVerification: () => Promise<OtpTimers>;
  cancelVerification: () => void;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  /** Deletes the signed-in account on the server, then clears this device's session and cached data. Throws when refused. */
  deleteAccount: () => Promise<void>;

  startRecovery: (email: string) => Promise<void>;
  resendRecovery: () => Promise<OtpTimers>;
  verifyRecoveryOtp: (otp: string) => Promise<void>;
  resetPassword: (newPassword: string, confirmNewPassword: string) => Promise<void>;
  endRecovery: () => void;

  /** The account after a profile change, as the server returned it. */
  updateUser: (user: User) => void;

  /** True right after a successful registration (email verified): Home shows the welcome toast once. */
  welcomePending: boolean;
  consumeWelcome: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [verification, setVerification] = useState<PendingVerification | null>(null);
  const [recovery, setRecovery] = useState<RecoveryState | null>(null);
  /** Memory only: never shown again after it was displayed, on a relaunch or for another session. */
  const [welcomePending, setWelcomePending] = useState(false);
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  /** Stores a new session (tokens only on native) and switches to the authenticated state. */
  const applySession = useCallback(async (payload: SessionPayload) => {
    if (payload.tokens) {
      tokenStorage.setAccessToken(payload.tokens.accessToken);
      await tokenStorage.setRefreshToken(payload.tokens.refreshToken);
    }
    await writeGuestMode(false);
    setUser(payload.user);
    setVerification(null);
    setRecovery(null);
    setStatus('authenticated');
  }, []);

  const clearSession = useCallback(async (next: AuthStatus = 'signedOut') => {
    await tokenStorage.clear();
    setUser(null);
    setStatus(next);
  }, []);

  /** Rotates the refresh token. Resolves false when the session is gone (logged out elsewhere, revoked, expired). */
  const refreshSession = useCallback(async (): Promise<boolean> => {
    const refreshToken = tokenStorage.usesBearerTokens ? await tokenStorage.getRefreshToken() : undefined;
    if (tokenStorage.usesBearerTokens && !refreshToken) return false;
    try {
      const payload = await authApi.refresh(refreshToken ?? undefined);
      if (payload.tokens) {
        tokenStorage.setAccessToken(payload.tokens.accessToken);
        await tokenStorage.setRefreshToken(payload.tokens.refreshToken);
      }
      setUser(payload.user);
      return true;
    } catch (error) {
      if (isApiClientError(error) && error.status === 401) await tokenStorage.clear();
      throw error;
    }
  }, []);

  // Wire the API client to this session.
  useEffect(() => {
    setAuthTokenProvider(() => tokenStorage.getAccessToken());
    setSessionRefresher(() => refreshSession().catch(() => false));
    setUnauthorizedHandler(() => {
      if (statusRef.current === 'authenticated') void clearSession();
    });
    return () => {
      setAuthTokenProvider(null);
      setSessionRefresher(null);
      setUnauthorizedHandler(null);
    };
  }, [refreshSession, clearSession]);

  // Restore the previous session at launch.
  useEffect(() => {
    let active = true;
    (async () => {
      let next: AuthStatus = 'signedOut';
      try {
        if (await refreshSession()) next = 'authenticated';
      } catch (error) {
        // Offline with a stored session: stay signed in; requests refresh once the network is back.
        if (isApiClientError(error) && error.kind !== 'http' && (await tokenStorage.getRefreshToken())) next = 'authenticated';
      }
      if (next === 'signedOut' && (await readGuestMode())) next = 'guest';
      if (active) setStatus(next);
    })();
    return () => {
      active = false;
    };
  }, [refreshSession]);

  // ---------------------------------------------------------------- sign in / up
  const login = useCallback(
    async (identifier: string, password: string): Promise<LoginOutcome> => {
      try {
        await applySession(await authApi.login(identifier.trim(), password));
        return 'signedIn';
      } catch (error) {
        if (isApiClientError(error) && error.code === 'EMAIL_NOT_VERIFIED') {
          const ticket = error.details as VerificationTicket;
          setVerification({ ...ticket, issuedAt: Date.now() });
          return 'verificationRequired';
        }
        throw error;
      }
    },
    [applySession],
  );

  const register = useCallback(async (body: RegisterBody) => {
    const ticket = await authApi.register(body);
    setVerification({ ...ticket, issuedAt: Date.now() });
  }, []);

  const verifyEmail = useCallback(
    async (otp: string) => {
      if (!verification) throw new Error('No pending verification');
      await applySession(await authApi.verifyEmail(verification.verificationToken, otp));
      setWelcomePending(true);
    },
    [verification, applySession],
  );

  const resendVerification = useCallback(async () => {
    if (!verification) throw new Error('No pending verification');
    const result = await authApi.resendVerification(verification.verificationToken);
    setVerification((current) => (current ? { ...current, ...result, issuedAt: Date.now() } : current));
    return result;
  }, [verification]);

  const cancelVerification = useCallback(() => setVerification(null), []);

  const continueAsGuest = useCallback(() => {
    void writeGuestMode(true);
    setStatus('guest');
  }, []);

  /**
   * Leaves the current session and shows the auth screens.
   *  - Guests have no server session: they leave guest mode immediately, with no request (the
   *    notification panel's "تسجيل الدخول" used to wait on a pointless /auth/logout call and
   *    looked stuck, or never moved on when the server was slow or unreachable).
   *  - Signed-in users: the local session is cleared first so the UI never waits on the network,
   *    then the server session is revoked with the captured refresh token.
   */
  /**
   * Account deletion: the server revokes every session and removes the push tokens, so nothing is
   * sent to /auth/logout afterwards. Locally: tokens, guest flag, flows in progress, unfinished
   * questionnaires and downloaded files are cleared, and the auth screens (Login) are shown.
   */
  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    await writeGuestMode(false);
    setWelcomePending(false);
    setVerification(null);
    setRecovery(null);
    clearAllDrafts();
    clearDocumentCache();
    clearReviewFileCache();
    await clearSession('signedOut');
  }, [clearSession]);

  const logout = useCallback(async () => {
    const wasAuthenticated = statusRef.current === 'authenticated';
    const refreshToken = wasAuthenticated && tokenStorage.usesBearerTokens ? await tokenStorage.getRefreshToken() : undefined;
    const accessToken = wasAuthenticated ? tokenStorage.getAccessToken() : null;
    await writeGuestMode(false);
    setWelcomePending(false);
    await clearSession('signedOut');
    if (!wasAuthenticated) return;
    try {
      await authApi.logout(refreshToken ?? undefined, accessToken);
    } catch (error) {
      // The device no longer holds the session; the server copy expires on its own.
      if (__DEV__) console.warn('[auth] server logout failed:', (error as Error)?.message);
    }
  }, [clearSession]);

  // ---------------------------------------------------------------- recovery
  const startRecovery = useCallback(async (rawEmail: string) => {
    const email = normalizeEmail(rawEmail);
    const result = await authApi.forgotPassword(email);
    setRecovery({
      email,
      maskedEmail: result.maskedEmail,
      timers: { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds, issuedAt: Date.now() },
      resetToken: null,
      completed: false,
    });
  }, []);

  const resendRecovery = useCallback(async () => {
    if (!recovery) throw new Error('No recovery in progress');
    const result = await authApi.resendResetOtp(recovery.email);
    const timers = { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds };
    setRecovery((current) => (current ? { ...current, timers: { ...timers, issuedAt: Date.now() } } : current));
    return timers;
  }, [recovery]);

  const verifyRecoveryOtp = useCallback(
    async (otp: string) => {
      if (!recovery) throw new Error('No recovery in progress');
      const { resetToken } = await authApi.verifyResetOtp(recovery.email, otp);
      setRecovery((current) => (current ? { ...current, resetToken } : current));
    },
    [recovery],
  );

  const resetPassword = useCallback(
    async (newPassword: string, confirmNewPassword: string) => {
      if (!recovery?.resetToken) throw new Error('Recovery not authorized');
      await authApi.resetPassword(recovery.resetToken, newPassword, confirmNewPassword);
      // The token is single-use: drop it. Any stored session was revoked by the server, so a user
      // who was signed in ("تغيير كلمة المرور") signs in again with the new password.
      await tokenStorage.clear();
      setRecovery((current) => (current ? { ...current, resetToken: null, completed: true } : current));
      if (statusRef.current === 'authenticated') {
        setUser(null);
        setStatus('signedOut');
      }
    },
    [recovery],
  );

  const updateUser = useCallback((next: User) => setUser((current) => (!current || current.id === next.id ? next : current)), []);
  const endRecovery = useCallback(() => setRecovery(null), []);
  const consumeWelcome = useCallback(() => setWelcomePending(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      verification,
      recovery,
      login,
      register,
      verifyEmail,
      resendVerification,
      cancelVerification,
      continueAsGuest,
      logout,
      deleteAccount,
      startRecovery,
      resendRecovery,
      verifyRecoveryOtp,
      resetPassword,
      endRecovery,
      updateUser,
      welcomePending,
      consumeWelcome,
    }),
    [welcomePending, consumeWelcome, status, user, verification, recovery, login, register, verifyEmail, resendVerification, cancelVerification, continueAsGuest, logout, deleteAccount, startRecovery, resendRecovery, verifyRecoveryOtp, resetPassword, endRecovery, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

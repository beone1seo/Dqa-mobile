import { api } from '../client';

/**
 * Revokes the session (native apps send their refresh token; web relies on the cookie).
 * `accessToken` is sent explicitly because the caller clears the local session before this
 * request runs: the backend falls back to it when no refresh token is available.
 */
export const logout = (refreshToken?: string, accessToken?: string | null) =>
  api.post<null>('/auth/logout', refreshToken ? { refreshToken } : {}, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined);

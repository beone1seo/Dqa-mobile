import { api } from '../client';

/** Revokes the session (native apps send their refresh token; web relies on the cookie). */
export const logout = (refreshToken?: string) => api.post<null>('/auth/logout', refreshToken ? { refreshToken } : {});

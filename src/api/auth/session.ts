import { api } from '../client';
import type { SessionPayload, User } from './types';

/** Rotates the refresh token and returns the signed-in user. */
export const refreshSession = (refreshToken?: string) => api.post<SessionPayload>('/auth/refresh', refreshToken ? { refreshToken } : {});

/** Profile of the signed-in user. */
export const getCurrentUser = () => api.get<{ user: User }>('/auth/me');

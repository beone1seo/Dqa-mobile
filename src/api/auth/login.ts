import { api } from '../client';
import type { SessionPayload } from './types';

/** Signs in with an email or Egyptian mobile number (native: tokens in the body; web: HttpOnly cookies). */
export const login = (identifier: string, password: string) => api.post<SessionPayload>('/auth/login', { identifier, password });

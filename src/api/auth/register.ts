import { api } from '../client';
import type { RegisterBody, VerificationTicket } from './types';

/** Creates an account and starts email verification. */
export const register = (body: RegisterBody) => api.post<VerificationTicket>('/auth/register', body);

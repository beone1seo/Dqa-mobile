import { api } from '../client';

/**
 * "حذف الحساب" (signed in): POST /api/auth/delete-account, the same endpoint the website uses. The
 * server revokes every session of the account and deletes or anonymizes its data.
 */
export const deleteAccount = () => api.post<{ deleted: true; retainedRequests: number }>('/auth/delete-account', { confirm: true });

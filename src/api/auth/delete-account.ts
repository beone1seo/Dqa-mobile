import { api } from '../client';

export const deleteAccount = () => api.post<{ deleted: true; retainedRequests: number }>('/auth/delete-account', { confirm: true });

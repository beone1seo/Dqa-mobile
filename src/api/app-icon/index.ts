import { api } from '../client';

/** GET /api/app-icon: the launcher icon chosen in the Dashboard ("أيقونة التطبيق"), same for everyone. */
export type AppIconSelection = { icon: string; updatedAt: string | null };

export const appIconApi = {
  get: () => api.get<AppIconSelection>('/app-icon'),
};

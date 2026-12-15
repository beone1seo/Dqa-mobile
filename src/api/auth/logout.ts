import { api } from '../client';

export const logout = (refreshToken?: string, accessToken?: string | null) =>
  api.post<null>('/auth/logout', refreshToken ? { refreshToken } : {}, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined);

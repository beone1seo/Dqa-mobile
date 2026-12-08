import { api } from '../client';

/** For the future Change Password screen (requires a signed-in session). */
export const changePassword = (currentPassword: string, newPassword: string, confirmNewPassword: string) =>
  api.post<{ revokedSessions: number }>('/auth/change-password', { currentPassword, newPassword, confirmNewPassword });

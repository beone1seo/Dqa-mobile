import { api } from '../client';

/** "تغيير كلمة المرور" (signed in): other sessions are signed out, this one continues. */
export const changePassword = (currentPassword: string, newPassword: string, confirmNewPassword: string) =>
  api.post<{ revokedSessions: number }>('/auth/change-password', { currentPassword, newPassword, confirmNewPassword });

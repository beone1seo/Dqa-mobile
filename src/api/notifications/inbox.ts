import { api } from '../client';

/** Notification destination identifier (backend notification-destinations.ts), never a URL. */
export type NotificationDestination = { screen: string; params: Record<string, string> } | null;

export type InboxNotification = {
  id: string;
  type: 'account_created' | 'password_reset' | 'password_changed' | 'new_login' | 'campaign' | (string & {});
  category: 'account' | 'security' | 'announcement' | 'review' | (string & {});
  title: string;
  body: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  destination: NotificationDestination;
  /** Extra link of the notification (an appointment's Google Maps location). */
  link?: { label: string; url: string } | null;
  context: { platform?: 'web' | 'mobile' } | null;
};

export type InboxPage = { items: InboxNotification[]; nextCursor: string | null; unreadCount: number };
export type NotificationPreferences = { pushEnabled: boolean; updatedAt: string | null };

/**
 * Signed-in user's notification inbox and account-wide preference (/api/notifications).
 * Every action is persisted by the backend; the app only reflects its answers.
 */
export const listNotifications = (options: { cursor?: string | null; limit?: number } = {}) =>
  api.get<InboxPage>('/notifications', {
    params: { ...(options.cursor && { cursor: options.cursor }), ...(options.limit && { limit: options.limit }) },
  });

export const getUnreadCount = () => api.get<{ unreadCount: number }>('/notifications/unread-count');
export const getNotification = (id: string) => api.get<{ notification: InboxNotification }>(`/notifications/${encodeURIComponent(id)}`);
export const markNotificationRead = (id: string) =>
  api.post<{ notification: InboxNotification; unreadCount: number }>(`/notifications/${encodeURIComponent(id)}/read`, {});
export const markAllNotificationsRead = () => api.post<{ updated: number; unreadCount: number }>('/notifications/read-all', {});
export const deleteNotification = (id: string) => api.delete<{ deleted: true; unreadCount: number }>(`/notifications/${encodeURIComponent(id)}`);
export const deleteAllNotifications = () => api.delete<{ deleted: number; unreadCount: number }>('/notifications');

export const getNotificationPreferences = () => api.get<NotificationPreferences>('/notifications/preferences');
export const updateNotificationPreferences = (pushEnabled: boolean) => api.put<NotificationPreferences>('/notifications/preferences', { pushEnabled });

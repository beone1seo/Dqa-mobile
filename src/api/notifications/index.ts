/** Backend notification endpoints (/api/notifications). */
import {
  deleteAllNotifications,
  deleteNotification,
  getNotification,
  getNotificationPreferences,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from './inbox';
import { registerExpoToken, removeExpoToken } from './subscriptions';

export type { InboxNotification, InboxPage, NotificationDestination, NotificationPreferences } from './inbox';
export type { PushScope } from './subscriptions';

export const notificationsApi = {
  // Push destination of this device (guests and signed-in users)
  registerExpoToken,
  removeExpoToken,
  // Inbox and account-wide preference (signed-in users)
  list: listNotifications,
  unreadCount: getUnreadCount,
  get: getNotification,
  markRead: markNotificationRead,
  markAllRead: markAllNotificationsRead,
  deleteOne: deleteNotification,
  deleteAll: deleteAllNotifications,
  preferences: getNotificationPreferences,
  updatePreferences: updateNotificationPreferences,
};

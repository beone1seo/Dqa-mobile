import { api } from '@/api';

export type PushScope = 'user' | 'guest';

/** Backend push-destination endpoints (/api/notifications). */
export const notificationsApi = {
  /** Registers / refreshes this device's Expo push token (attached to the user when signed in, else guest). */
  registerExpoToken: (body: { installationId: string; platform: 'ios' | 'android'; token: string }) =>
    api.put<{ scope: PushScope }>('/notifications/subscriptions', { channel: 'expo', ...body }),
};

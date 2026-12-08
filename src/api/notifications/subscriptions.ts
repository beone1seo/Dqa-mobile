import { api } from '../client';

export type PushScope = 'user' | 'guest';

/** Registers / refreshes this device's Expo push token (attached to the user when signed in, else guest). */
export const registerExpoToken = (body: { installationId: string; platform: 'ios' | 'android'; token: string }) =>
  api.put<{ scope: PushScope }>('/notifications/subscriptions', { channel: 'expo', ...body });

/** Removes this device's token (notifications turned off on this device). */
export const removeExpoToken = (body: { installationId: string; token: string }) =>
  api.post<{ removed: boolean }>('/notifications/subscriptions/remove', { installationId: body.installationId, key: body.token });

import { router } from 'expo-router';

import type { MyRequest } from '@/api/requests';

/** The two parts of "طلباتي": submitted requests, and conversations / messages with DQA. */
export type MyRequestsSection = 'requests' | 'messages';

export const isMyRequestsSection = (value: unknown): value is MyRequestsSection => value === 'requests' || value === 'messages';

/** "طلباتي" tab (optionally on one of its sections), closing the screens above it. */
export const openMyRequests = (section: MyRequestsSection = 'requests') => {
  const href = { pathname: '/requests', params: { section } } as const;
  return router.canDismiss() ? router.dismissTo(href) : router.navigate(href);
};

/** "طلباتي" on its conversations section (what "رسائلي مع دقة" used to be). */
export const openMyMessages = () => openMyRequests('messages');

/** The exact request or conversation of an entry of "طلباتي". */
export const openRequest = (item: Pick<MyRequest, 'id' | 'kind'>) =>
  item.kind === 'contact' ? router.push({ pathname: '/messages/[id]', params: { id: item.id } }) : router.push({ pathname: '/reviews/[id]', params: { id: item.id } });

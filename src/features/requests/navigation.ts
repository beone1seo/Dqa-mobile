import { router } from 'expo-router';

import type { MyRequest } from '@/api/requests';

/** "طلباتي" tab, closing the screens above it. */
export const openMyRequests = () => (router.canDismiss() ? router.dismissTo('/requests') : router.navigate('/requests'));

/** The exact request or conversation of an entry of "طلباتي". */
export const openRequest = (item: Pick<MyRequest, 'id' | 'kind'>) =>
  item.kind === 'contact' ? router.push({ pathname: '/messages/[id]', params: { id: item.id } }) : router.push({ pathname: '/reviews/[id]', params: { id: item.id } });

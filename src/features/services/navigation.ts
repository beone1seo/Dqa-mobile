import { router } from 'expo-router';

import type { ContactTopic } from '@/api/contact';

/** Single place for the services routes (src/app/services). */
export const servicesNav = {
  /** "جميع الخدمات" (references 12, 13). */
  openAll: () => router.push('/services'),
  /** Sub-services of one service (reference 17). */
  openService: (serviceId: string) => router.push({ pathname: '/services/[serviceId]', params: { serviceId } }),
  /** A sub-service, by its slug path under the service (e.g. ['licenses-registers', 'needs-card']). */
  openSubService: (serviceId: string, path: readonly string[]) =>
    router.push({ pathname: '/services/[serviceId]/[...path]', params: { serviceId, path: [...path] } }),
  /** A node by its full slug path from the main service (health-check destinations). */
  openPath: (path: readonly string[]) => {
    const [serviceId, ...rest] = path;
    if (!serviceId) return;
    if (rest.length) router.push({ pathname: '/services/[serviceId]/[...path]', params: { serviceId, path: rest } });
    else router.push({ pathname: '/services/[serviceId]', params: { serviceId } });
  },
  /** Quick health check entry (situations -> services). */
  openHealthCheck: () => router.push('/services/health-check'),
  /** "تواصل معانا": the contact form, with the requested service or subject already selected. */
  contactOffice: (request: { serviceId?: string; topic?: ContactTopic } = {}) => router.push({ pathname: '/contact', params: request }),
  /** "أرفق مستنداتك للمراجعة": a review request for this service (signed-in customers). */
  requestReview: (service: { id?: string; title: string }) =>
    router.push({ pathname: '/reviews/new', params: { ...(service.id && { serviceId: service.id }), serviceTitle: service.title } }),
};

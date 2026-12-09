import { router } from 'expo-router';

/** Single place for the services routes (src/app/services). */
export const servicesNav = {
  /** "جميع الخدمات" (references 12, 13). */
  openAll: () => router.push('/services'),
  /** Sub-services of one service (reference 17). */
  openService: (serviceId: string) => router.push({ pathname: '/services/[serviceId]', params: { serviceId } }),
  /** A sub-service, by its id path under the service (e.g. ['licenses-registers', 'needs-card']). */
  openSubService: (serviceId: string, path: readonly string[]) =>
    router.push({ pathname: '/services/[serviceId]/[...path]', params: { serviceId, path: [...path] } }),
  /** Quick health check entry (situations -> services). */
  openHealthCheck: () => router.push('/services/health-check'),
  /** The office contact form on Home (the existing way to reach DQA). */
  contactOffice: () => router.navigate({ pathname: '/', params: { focus: 'contact' } }),
};

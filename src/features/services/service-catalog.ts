import type { ServiceNode } from '@/api/catalog';
import { ICON_GLYPHS, type IconName } from '@/design-system';

/**
 * DQA services catalogue: types and lookups over the backend tree (GET /api/services, managed
 * from the Admin Dashboard). There is no bundled catalogue: the data comes from catalog-store.ts.
 * A main service and its sub-services share one shape and nest to any depth; a node is
 * addressed by its slug path from the main service (route /services/[serviceId]/[...path]).
 */

export type { HealthCheckEmergencyAction, HealthCheckFlow, HealthCheckOptionData, HealthCheckQuestion, ServiceNode } from '@/api/catalog';

/** A main service (top level of the tree). */
export type Service = ServiceNode;
/** A sub-service at any depth. */
export type SubService = ServiceNode;

/** Hero text of a sub-services screen when the service has no intro of its own (reference 17). */
export const SUB_SERVICES_INTRO = 'اختر الخدمة الفرعية المناسبة لوضع شركتك وسنوجّهك عبر الأسئلة اللازمة للوصول للتوصية الدقيقة.';

const FALLBACK_ICON: IconName = 'folder_open';

/** Icon names come from the backend; anything this app version cannot draw gets a neutral icon. */
export function toIconName(name: string | null | undefined): IconName {
  return name && Object.prototype.hasOwnProperty.call(ICON_GLYPHS, name) ? (name as IconName) : FALLBACK_ICON;
}

export function getService(services: readonly Service[] | null | undefined, serviceId: string): Service | undefined {
  return services?.find((service) => service.slug === serviceId);
}

/** Resolves a sub-service by its slug path under a service (e.g. ['licenses-registers', 'needs-card']). */
export function getSubService(service: Service, path: readonly string[]): SubService | undefined {
  let level: readonly SubService[] = service.children;
  let node: SubService | undefined;
  for (const id of path) {
    node = level.find((item) => item.slug === id);
    if (!node) return undefined;
    level = node.children;
  }
  return node;
}

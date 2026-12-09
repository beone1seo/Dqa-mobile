import type { Service } from './service-catalog';

/** Arabic-insensitive normalisation for local search (alef/ya/ta marbuta forms, diacritics). */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

/** Text a service is searched by: its own copy plus every sub-service title and keywords, at every level. */
function searchText(service: Service): string {
  const titles: string[] = [];
  const walk = (items: readonly Service[]) => {
    for (const item of items) {
      titles.push(item.title, item.listTitle, item.subtitle, item.keywords);
      walk(item.children);
    }
  };
  walk(service.children);
  return `${service.category} ${service.title} ${service.subtitle} ${service.description} ${service.keywords} ${titles.join(' ')}`;
}

/** Services matching the query (all services for an empty query). */
export function filterServices(services: readonly Service[], query: string): readonly Service[] {
  const q = normalizeArabic(query);
  if (!q) return services;
  return services.filter((service) => normalizeArabic(searchText(service)).includes(q));
}

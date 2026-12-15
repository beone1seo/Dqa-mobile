import type { ServiceNode } from '@/api/catalog';
import { normalizeArabic } from '@/features/services/search';
import { toAsciiDigits } from '@/utils/digits';

/** One service of the catalogue (main service or sub-service at any depth), ready to be searched. */
export type SearchEntry = {
  node: ServiceNode;
  /** Slug path from the main service, e.g. ['company-formation', 'new-company']. */
  path: string[];
  /** Titles of the services above it, main service first ("تأسيس الشركات › ..."). */
  trail: string[];
  title: string;
  /** Normalised fields, best first. */
  fields: { title: string; listTitle: string; keywords: string; subtitle: string; category: string; description: string; trail: string };
};

/** Arabic-insensitive, digit-insensitive, punctuation-free form used on both sides of a search. */
export function normalizeSearch(text: string | null | undefined): string {
  return normalizeArabic(toAsciiDigits(text ?? ''))
    // Punctuation (Latin and Arabic) separates words; an explicit list, so no Unicode property escapes are needed.
    .replace(/[.,،؛;:!?؟"'«»()[\]{}\-_/\\|+*&^%$#@~`<>=•…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Flattens the backend service tree (GET /api/catalog/services) into searchable entries. */
export function buildSearchIndex(services: readonly ServiceNode[]): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const walk = (nodes: readonly ServiceNode[], path: string[], trail: string[]) => {
    for (const node of nodes) {
      const nodePath = [...path, node.slug];
      entries.push({
        node,
        path: nodePath,
        trail,
        title: node.title,
        fields: {
          title: normalizeSearch(node.title),
          listTitle: normalizeSearch(node.listTitle),
          keywords: normalizeSearch(node.keywords),
          subtitle: normalizeSearch(node.subtitle),
          category: normalizeSearch(node.category),
          description: normalizeSearch(`${node.description} ${node.intro}`),
          trail: normalizeSearch(trail.join(' ')),
        },
      });
      walk(node.children ?? [], nodePath, [...trail, node.title]);
    }
  };
  walk(services, [], []);
  return entries;
}

/** Weight of a match per field: a hit in the title counts far more than one in the description. */
const WEIGHTS: Record<keyof SearchEntry['fields'], number> = {
  title: 12,
  listTitle: 10,
  keywords: 8,
  subtitle: 5,
  category: 4,
  trail: 3,
  description: 2,
};
const FIELDS = Object.keys(WEIGHTS) as (keyof SearchEntry['fields'])[];

/**
 * Services matching every word of the query (in any field), best first: title matches, then
 * keywords, subtitle, category, parent services and description; a title starting with the query
 * comes first. Empty query: no results.
 */
export function searchServices(entries: readonly SearchEntry[], query: string, limit = 50): SearchEntry[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const words = q.split(' ');
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of entries) {
    let score = 0;
    let all = true;
    for (const word of words) {
      let best = 0;
      for (const field of FIELDS) {
        const text = entry.fields[field];
        if (!text.includes(word)) continue;
        // Whole word or word start counts more than a match inside a word.
        const atWordStart = text.startsWith(word) || text.includes(` ${word}`);
        best = Math.max(best, WEIGHTS[field] * (atWordStart ? 1.5 : 1));
      }
      if (!best) {
        all = false;
        break;
      }
      score += best;
    }
    if (!all) continue;
    if (entry.fields.title.startsWith(q)) score += 20;
    else if (entry.fields.title.includes(q)) score += 10;
    // Main services before their sub-services when equally relevant.
    score -= entry.path.length * 0.5;
    scored.push({ entry, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'ar'))
    .slice(0, limit)
    .map(({ entry }) => entry);
}

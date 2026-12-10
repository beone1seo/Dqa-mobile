import { api } from '../client';

/**
 * Managed content pages (/api/pages, public): "من نحن", Privacy Policy and Terms of Use. Their
 * whole text is written and published from the Admin Dashboard; the website shows the same pages.
 * Every text field is plain text (rendered as text, never HTML); paragraphs may contain line
 * breaks. Optional fields are absent when not set.
 */

export type ContentPageKey = 'about' | 'privacy' | 'terms';

export type ContentImage = { url: string; alt: string };

export type ContentBlock =
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'heading'; text: string }
  | { id: string; type: 'list'; style: 'bullet' | 'check' | 'number'; items: string[] }
  | { id: string; type: 'image'; url: string; alt: string; caption?: string }
  | { id: string; type: 'note'; text: string };

export type FeatureItem = { id: string; icon: string; tone: 'orange' | 'navy'; title: string; text: string };

export type SpotlightTarget = 'contact' | 'services' | 'health-check' | 'register';

export type ContentSection =
  | { id: string; type: 'hero'; badge?: string; title: string; subtitle?: string; image?: ContentImage }
  | { id: string; type: 'content'; title: string; icon?: string; highlight?: boolean; blocks: ContentBlock[] }
  | { id: string; type: 'features'; title: string; items: FeatureItem[] }
  | {
      id: string;
      type: 'spotlight';
      badge?: string;
      title: string;
      subtitle?: string;
      icon?: string;
      footnote?: string;
      cta?: { label: string; target: SpotlightTarget };
    };

export type ContentPage = {
  key: ContentPageKey;
  path: string;
  title: string;
  heading: string;
  intro: string;
  summary: string;
  statusNote: string;
  tocHeading: string;
  sections: ContentSection[];
  /** Changes on every publication. */
  revision: number;
  /** ISO date of the publication in force ("آخر تحديث" of the legal documents). */
  publishedAt: string | null;
  /** Legal documents: the version a registration must accept. null for "من نحن". */
  version: string | null;
};

/** Versions of the legal documents in force (the ones a registration must accept). */
export type LegalVersions = { terms: string; privacy: string };

export const pagesApi = {
  /** A published page; 404 CONTENT_PAGE_NOT_FOUND when it is not published. */
  get: (key: ContentPageKey) => api.get<{ page: ContentPage }>(`/pages/${key}`).then((data) => data.page),
  legalVersions: () => api.get<{ versions: LegalVersions }>('/pages/legal/versions').then((data) => data.versions),
};

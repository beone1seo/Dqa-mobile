import { api } from '../client';

/**
 * Managed content pages (/api/pages, public): the system pages ("من نحن", Privacy Policy, Terms of
 * Use) and every page added in the Admin Dashboard. Their text, address (slug), design (layout) and
 * menu visibility are managed there; the website shows the same pages. Pages are opened by their
 * stable key, never by their slug (which an admin can change).
 * Every text field is plain text (rendered as text, never HTML); paragraphs may contain line
 * breaks. Optional fields are absent when not set.
 */

/** "about", "privacy", "terms", or "page-…" for a page added in the Dashboard. */
export type ContentPageKey = string;

/** Design of a page: "sections" = the من نحن design, "legal" = the legal document design. */
export type PageLayout = 'sections' | 'legal';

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
  /** Website address ("/about"), managed in the Dashboard. */
  path: string;
  slug: string;
  layout: PageLayout;
  /** A registration document (terms / privacy): versioned. */
  legal: boolean;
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

/** A published page in the list (menus, page layouts). */
export type PageSummary = {
  key: ContentPageKey;
  slug: string;
  path: string;
  layout: PageLayout;
  legal: boolean;
  /** System pages (من نحن, legal documents) have their own entries in the app. */
  system: boolean;
  title: string;
  summary: string;
  showInMenu: boolean;
  order: number;
};

/** Versions of the legal documents in force (the ones a registration must accept). */
export type LegalVersions = { terms: string; privacy: string };

/** Title (consent and link labels) and address of each registration document. */
export type LegalDocumentLink = { key: 'terms' | 'privacy'; title: string; slug: string; path: string; version: string };

export const pagesApi = {
  /** Published pages, in the Dashboard order. */
  list: () => api.get<{ pages: PageSummary[] }>('/pages').then((data) => data.pages ?? []),
  /** A published page; 404 CONTENT_PAGE_NOT_FOUND when it is not published. */
  get: (key: ContentPageKey) => api.get<{ page: ContentPage }>(`/pages/${encodeURIComponent(key)}`).then((data) => data.page),
  legalVersions: () => api.get<{ versions: LegalVersions }>('/pages/legal/versions').then((data) => data.versions),
  /** Versions in force plus the documents' titles and addresses. */
  legal: () =>
    api
      .get<{ versions: LegalVersions; documents?: LegalDocumentLink[] }>('/pages/legal/versions')
      .then((data) => ({ versions: data.versions, documents: data.documents ?? [] })),
};

/**
 * Old addresses (a slug changed): the current address of what lived at `path` ("/services/a/b",
 * "/about-us"), or null. The backend answers with live addresses only, so this never loops.
 */
export const redirectsApi = {
  resolve: (path: string) =>
    api
      .get<{ path: string; kind: 'service' | 'page' }>('/redirects/resolve', { params: { path } })
      .then((data) => data)
      .catch(() => null),
};

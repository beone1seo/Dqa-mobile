import type { LegalVersions } from '@/api/pages';

/**
 * Terms of Use and Privacy Policy.
 *
 * Their text and versions are managed from the Admin Dashboard and served by the backend
 * (GET /api/pages/terms, /api/pages/privacy; versions in force: GET /api/pages/legal/versions),
 * the same source as the website. Nothing of their content is bundled in the app.
 */
export type LegalDocumentId = 'terms' | 'privacy';

export const isLegalDocumentId = (value: unknown): value is LegalDocumentId => value === 'terms' || value === 'privacy';

/**
 * How a document opens:
 *  - 'modal': from Register only, a native modal over the form (route /legal-modal),
 *  - 'page':  anywhere else, a regular screen pushed on the stack (routes /legal/terms, /legal/privacy).
 */
export type LegalPresentation = 'page' | 'modal';

/** Navigation labels of the links to the documents (their content comes from the API). */
export const LEGAL_LINK_LABELS: Record<LegalDocumentId, string> = {
  terms: 'الشروط والأحكام',
  privacy: 'سياسة الخصوصية',
};

/** Screens of the documents (outside the auth / app groups: reachable signed in or out). */
export const LEGAL_MODAL_ROUTE = '/legal-modal' as const;

export const LEGAL_ROUTES = {
  terms: '/legal/terms',
  privacy: '/legal/privacy',
} as const satisfies Record<LegalDocumentId, string>;

/**
 * Registration body field proving the user accepted the documents in force. `versions` come from
 * the backend (GET /api/pages/legal/versions), which refuses any other version.
 */
export const legalConsentBody = (versions: LegalVersions) => ({
  accepted: true as const,
  termsVersion: versions.terms,
  privacyVersion: versions.privacy,
});

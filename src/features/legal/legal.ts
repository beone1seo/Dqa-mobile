import type { LegalVersions } from '@/api/pages';

export type LegalDocumentId = 'terms' | 'privacy';

export const isLegalDocumentId = (value: unknown): value is LegalDocumentId => value === 'terms' || value === 'privacy';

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

export const legalConsentBody = (versions: LegalVersions) => ({
  accepted: true as const,
  termsVersion: versions.terms,
  privacyVersion: versions.privacy,
});

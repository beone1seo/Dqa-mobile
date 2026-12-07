import documents from './legal-documents.json';

/**
 * Terms of Use and Privacy Policy.
 *
 * legal-documents.json is the shared source of both documents' text AND versions. The website
 * holds a byte-identical copy (DQA website: src/features/legal/legal-documents.json); edit both
 * together so the platforms never diverge. The versions must equal the ones in force on the
 * backend (DQA Backend: src/modules/legal/legal-documents.ts), which refuses registrations that
 * accepted any other version.
 */
export type LegalDocumentId = 'terms' | 'privacy';

export type LegalSection = {
  title: string;
  body?: string;
  /** Bulleted items; `marker` picks the bullet (hollow circle or check). */
  items?: string[];
  marker?: 'circle' | 'check';
  /** Emphasized section (orange border), as in the approved design. */
  highlight?: boolean;
};

export type LegalDocument = {
  version: string;
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
};

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = documents as Record<LegalDocumentId, LegalDocument>;

/** Screens of the documents (outside the auth / app groups: reachable signed in or out). */
export const LEGAL_ROUTES = {
  terms: '/legal/terms',
  privacy: '/legal/privacy',
} as const satisfies Record<LegalDocumentId, string>;

/** Registration body field proving the user accepted the documents displayed by this app. */
export const legalConsentBody = () => ({
  accepted: true as const,
  termsVersion: LEGAL_DOCUMENTS.terms.version,
  privacyVersion: LEGAL_DOCUMENTS.privacy.version,
});

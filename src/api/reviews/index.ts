import type { QuestionnaireAnswer } from '../catalog';
import { api } from '../client';
import type { CustomerDocument } from '../documents';
import type { Appointment, ReplyDestination, RequestAnswer, RequestSource } from '../requests';

/**
 * The signed-in customer's review requests ("طلبات المراجعة", /api/review-requests). The backend
 * scopes every call to the session's account; statuses only change through the dedicated actions.
 */

export type ReviewStatus = 'submitted' | 'under_review' | 'info_required' | 'reviewed' | 'offer_sent' | 'accepted' | 'rejected' | 'completed';
export type ContactPreference = 'whatsapp' | 'call' | 'office';
export type CompanyRole = 'owner' | 'finance' | 'admin_hr' | 'entrepreneur';
export type LegalEntity = 'not_established' | 'sole_professional' | 'llc' | 'jsc' | 'partnership';
export type TransactionVolume = 'just_starting' | 'under_1m' | 'from_1m_to_20m' | 'over_20m';
export type AccountingStatus = 'no_accountant' | 'internal_accountant' | 'change_auditor';
export type ReviewFileKind = 'review_report' | 'final_deliverable' | 'quotation' | 'supporting_document' | 'other';
export type OfferStatus = 'sent' | 'superseded' | 'accepted' | 'rejected';

export type Labelled<T extends string> = { value: T; label: string };

export type ReviewRequestSummary = {
  id: string;
  /** e.g. DQA-2026-00042 */
  number: string;
  status: ReviewStatus;
  statusLabel: string;
  /** 'questionnaire' (questions of a service) or 'documents' (document review). */
  source: RequestSource;
  sourceLabel: string;
  /** Latest appointment set by the team. */
  appointment: Appointment | null;
  service: { id: string; title: string; path: string } | null;
  description: string;
  noticeReceivedAt: string | null;
  contactPreference: Labelled<ContactPreference>;
  documentCount: number;
  currentOffer: { id: string; version: number; status: OfferStatus } | null;
  submittedAt: string;
  statusChangedAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** The customer has something to do (answer an information request, decide on a quotation). */
  awaitingCustomer: boolean;
};

export type ReviewRequestsPage = { items: ReviewRequestSummary[]; page: number; limit: number; total: number; totalPages: number };

export type ReviewCounts = { total: number; byStatus: Record<ReviewStatus, number>; open: number; actionRequired: number; files: number };

/** Prefill of the request form: the account, then the last request's company details. */
export type ReviewProfileDefaults = {
  profile: {
    fullName: string;
    companyRole: CompanyRole | null;
    phone: string;
    governorate: string;
    area: string;
    companyName: string;
    businessActivity: string;
    taxOffice: string;
    legalEntity: LegalEntity | null;
    transactionVolume: TransactionVolume | null;
    accountingStatus: AccountingStatus | null;
  };
  contactPreference: ContactPreference | null;
};

/** Profile snapshot stored with a request (detail). */
export type ReviewProfile = {
  fullName: string;
  companyRole: Labelled<CompanyRole> | null;
  phone: string;
  governorate: string;
  area: string | null;
  companyName: string | null;
  businessActivity: string | null;
  taxOffice: string | null;
  legalEntity: Labelled<LegalEntity> | null;
  transactionVolume: TransactionVolume | null;
  accountingStatus: Labelled<AccountingStatus> | null;
};

/** A file DQA made available on a request (report, deliverable, quotation…). */
export type ReviewFile = {
  id: string;
  kind: ReviewFileKind;
  kindLabel: string;
  name: string;
  description: string | null;
  originalName: string;
  fileType: string;
  extension: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  availableAt: string | null;
};

export type ReviewFileWithRequest = ReviewFile & { request: { id: string; number: string } };
export type ReviewFilesPage = { items: ReviewFileWithRequest[]; page: number; limit: number; total: number; totalPages: number };

export type ReviewOffer = {
  id: string;
  version: number;
  amount: number;
  currency: 'EGP';
  scope: string;
  includedServices: string[];
  terms: string | null;
  governmentFees: { included: boolean; amount: number | null; note: string | null };
  expiresAt: string | null;
  /** Sent and past its expiry date. */
  expired: boolean;
  file: ReviewFile | null;
  status: OfferStatus;
  statusLabel: string;
  sentAt: string;
  decision: { value: 'accepted' | 'rejected'; at: string; reason: string | null } | null;
};

export type ReviewMessage = {
  id: string;
  author: 'customer' | 'dqa';
  kind: 'message' | 'info_request' | 'customer_reply' | 'review_summary';
  body: string;
  documentIds: string[];
  destination: ReplyDestination | null;
  appointment: Appointment | null;
  createdAt: string;
};

export type ReviewTimelineType =
  | 'created'
  | 'documents_added'
  | 'status_changed'
  | 'customer_message'
  | 'admin_message'
  | 'info_requested'
  | 'offer_sent'
  | 'offer_accepted'
  | 'offer_rejected'
  | 'file_visibility_changed'
  | 'document_removed';

export type ReviewTimelineEvent = {
  id: string;
  type: ReviewTimelineType | (string & {});
  actor: 'customer' | 'dqa';
  fromStatus: ReviewStatus | null;
  toStatus: ReviewStatus | null;
  toStatusLabel: string | null;
  data: { offerVersion: number | null; documentCount: number | null; fileKind: string | null; fileName: string | null };
  at: string;
};

/** A customer document as attached to a request. */
export type ReviewAttachedDocument = Omit<CustomerDocument, 'requests' | 'locked'> & {
  requestNote: string | null;
  stage: 'initial' | 'additional';
  addedAt: string;
};

export type ReviewRequestDetail = {
  request: ReviewRequestSummary & {
    profile: ReviewProfile;
    actions: { canAddDocuments: boolean; canReply: boolean; canDecideOffer: boolean };
  };
  /** Answers of the questionnaire the request came from (empty otherwise). */
  answers: RequestAnswer[];
  documents: ReviewAttachedDocument[];
  messages: ReviewMessage[];
  /** Newest version first. */
  offers: ReviewOffer[];
  files: ReviewFile[];
  timeline: ReviewTimelineEvent[];
};

export type ReviewAttachment = { id: string; note?: string };

export type ReviewProfileInput = {
  fullName: string;
  companyRole: CompanyRole;
  phone: string;
  governorate: string;
  area?: string;
  companyName?: string;
  businessActivity?: string;
  taxOffice?: string;
  legalEntity?: LegalEntity;
  transactionVolume?: TransactionVolume;
  accountingStatus?: AccountingStatus;
};

export type CreateReviewRequestBody = {
  /** 8-64 [A-Za-z0-9_-], generated once per form session and reused on retry (idempotent). */
  clientKey: string;
  serviceId?: string;
  description?: string;
  /** YYYY-MM-DD, not in the future. */
  noticeReceivedAt?: string;
  contactPreference: ContactPreference;
  profile: ReviewProfileInput;
  documents: ReviewAttachment[];
};

/** A finished questionnaire: the backend checks the answers against the current questions. */
export type QuestionnaireRequestBody = {
  clientKey: string;
  serviceId: string;
  answers: QuestionnaireAnswer[];
  contactPreference: ContactPreference;
  profile: ReviewProfileInput;
  description?: string;
};

const BASE = '/review-requests';
const path = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

export const reviewsApi = {
  summary: () => api.get<ReviewCounts>(`${BASE}/summary`),
  profileDefaults: () => api.get<ReviewProfileDefaults>(`${BASE}/profile-defaults`),
  list: (params: { status?: ReviewStatus; page?: number; limit?: number } = {}) => api.get<ReviewRequestsPage>(BASE, { params }),
  files: (params: { page?: number; limit?: number } = {}) => api.get<ReviewFilesPage>(`${BASE}/files`, { params }),
  /** 201 (or 200 when the same clientKey already created it). */
  create: (body: CreateReviewRequestBody) => api.post<{ request: ReviewRequestSummary }>(BASE, body),
  createFromQuestionnaire: (body: QuestionnaireRequestBody) => api.post<{ request: ReviewRequestSummary }>(`${BASE}/questionnaire`, body),
  get: (id: string) => api.get<ReviewRequestDetail>(path(id)),
  addDocuments: (id: string, documents: ReviewAttachment[]) => api.post<ReviewRequestDetail>(`${path(id)}/documents`, { documents }),
  /** A message and/or more documents. Answering an information request moves it back to "submitted". */
  sendMessage: (id: string, body: { body?: string; documents?: ReviewAttachment[] }) => api.post<ReviewRequestDetail>(`${path(id)}/messages`, body),
  acceptOffer: (id: string, offerId: string) => api.post<ReviewRequestDetail>(`${path(id)}/offers/${encodeURIComponent(offerId)}/accept`, {}),
  rejectOffer: (id: string, offerId: string, reason?: string) =>
    api.post<ReviewRequestDetail>(`${path(id)}/offers/${encodeURIComponent(offerId)}/reject`, reason ? { reason } : {}),
  /** Path of the authenticated DQA file stream (relative to the API root). */
  filePath: (id: string, fileId: string, disposition: 'inline' | 'attachment') =>
    `${path(id)}/files/${encodeURIComponent(fileId)}?disposition=${disposition}`,
};

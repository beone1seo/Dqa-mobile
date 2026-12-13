import type { AxiosProgressEvent } from 'axios';

import { api } from '../client';

/**
 * The signed-in customer's documents (/api/documents). The backend scopes every call to the
 * session's account: the app never sends a user id, and another customer's document id answers 404.
 */

export type DocumentCategory = 'tax' | 'legal' | 'identity';

/** Optional document type (what the file is), used by review requests. */
export type DocumentType = 'commercial_register' | 'tax_card' | 'form_19' | 'financial_statements' | 'notice' | 'other';

/** A review request a document is attached to. */
export type DocumentRequestLink = {
  id: string;
  number: string;
  status: string;
  statusLabel: string;
  /** The request is under active review: the document cannot be deleted meanwhile. */
  locksDeletion: boolean;
};

export type CustomerDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  categoryLabel: string;
  notes: string | null;
  docType: DocumentType | null;
  docTypeLabel: string | null;
  /** Always 'customer': files from DQA belong to review requests. */
  origin: 'customer';
  originalName: string;
  /** PDF, JPG or PNG. */
  fileType: string;
  extension: 'pdf' | 'jpg' | 'png';
  mimeType: string;
  /** Bytes. */
  size: number;
  uploadedAt: string;
  updatedAt: string;
  /** Review requests using this document. */
  requests: DocumentRequestLink[];
  /**
   * Cannot be deleted right now: a request using it is under active review (rename / notes stay
   * possible). Deletable again once no request using it is under review.
   */
  locked: boolean;
};

export type DocumentPage = { items: CustomerDocument[]; page: number; limit: number; total: number; totalPages: number };

export type DocumentSummary = {
  total: number;
  byCategory: Record<DocumentCategory, number>;
  lastUploadedAt: string | null;
  /** Storage used by the documents. */
  totalBytes: number;
  limits: { maxFileBytes: number; maxDocuments: number; fileTypes: string[] };
  /** False while the server refuses uploads (its private storage is not ready); reading still works. */
  uploadsAvailable?: boolean;
};

/** A picked file: a local URI on iOS / Android, a browser File on Expo web. */
export type UploadFile = { uri: string; name: string; mimeType: string; webFile?: Blob };

export type UploadDocumentInput = { name: string; category: DocumentCategory; notes?: string; docType?: DocumentType; file: UploadFile };

/** Code of the 409 answered when deleting a document while a request using it is under review. */
export const DOCUMENT_LOCKED = 'DOCUMENT_LOCKED';

const path = (id: string) => `/documents/${encodeURIComponent(id)}`;

export const documentsApi = {
  list: (params: { category?: DocumentCategory; search?: string; page?: number; limit?: number } = {}) => api.get<DocumentPage>('/documents', { params }),
  summary: () => api.get<DocumentSummary>('/documents/summary'),
  get: (id: string) => api.get<{ document: CustomerDocument }>(path(id)),
  update: (id: string, body: { name?: string; category?: DocumentCategory; notes?: string | null; docType?: DocumentType | null }) =>
    api.patch<{ document: CustomerDocument }>(path(id), body),
  /** 409 DOCUMENT_LOCKED while a review request using the document is under review. */
  remove: (id: string) => api.delete<{ deleted: true }>(path(id)),

  /** Multipart upload; `onProgress` receives the real fraction sent (0..1). */
  upload: (input: UploadDocumentInput, onProgress?: (fraction: number) => void) => {
    const body = new FormData();
    body.append('name', input.name);
    body.append('category', input.category);
    if (input.notes) body.append('notes', input.notes);
    if (input.docType) body.append('docType', input.docType);
    if (input.file.webFile) body.append('file', input.file.webFile, input.file.name);
    // React Native's FormData takes a { uri, name, type } descriptor for a local file.
    else body.append('file', { uri: input.file.uri, name: input.file.name, type: input.file.mimeType } as unknown as Blob);
    return api.post<{ document: CustomerDocument }>('/documents', body, {
      // multipart: the platform adds the boundary.
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
      onUploadProgress: onProgress
        ? (event: AxiosProgressEvent) => {
            if (event.total) onProgress(Math.min(1, event.loaded / event.total));
          }
        : undefined,
    });
  },

  /** Path of the authenticated file stream (relative to the API root). */
  filePath: (id: string, disposition: 'inline' | 'attachment') => `${path(id)}/file?disposition=${disposition}`,
};

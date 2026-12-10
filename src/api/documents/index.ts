import type { AxiosProgressEvent } from 'axios';

import { api } from '../client';

/**
 * The signed-in customer's documents (/api/documents). The backend scopes every call to the
 * session's account: the app never sends a user id, and another customer's document id answers 404.
 */

export type DocumentCategory = 'tax' | 'legal' | 'identity';

export type CustomerDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  categoryLabel: string;
  notes: string | null;
  originalName: string;
  /** PDF, JPG or PNG. */
  fileType: string;
  extension: 'pdf' | 'jpg' | 'png';
  mimeType: string;
  /** Bytes. */
  size: number;
  uploadedAt: string;
  updatedAt: string;
};

export type DocumentPage = { items: CustomerDocument[]; page: number; limit: number; total: number; totalPages: number };

export type DocumentSummary = {
  total: number;
  byCategory: Record<DocumentCategory, number>;
  lastUploadedAt: string | null;
  limits: { maxFileBytes: number; maxDocuments: number; fileTypes: string[] };
};

/** A picked file: a local URI on iOS / Android, a browser File on Expo web. */
export type UploadFile = { uri: string; name: string; mimeType: string; webFile?: Blob };

export type UploadDocumentInput = { name: string; category: DocumentCategory; notes?: string; file: UploadFile };

const path = (id: string) => `/documents/${encodeURIComponent(id)}`;

export const documentsApi = {
  list: (params: { category?: DocumentCategory; page?: number; limit?: number } = {}) => api.get<DocumentPage>('/documents', { params }),
  summary: () => api.get<DocumentSummary>('/documents/summary'),
  get: (id: string) => api.get<{ document: CustomerDocument }>(path(id)),
  update: (id: string, body: { name?: string; category?: DocumentCategory; notes?: string | null }) =>
    api.patch<{ document: CustomerDocument }>(path(id), body),
  remove: (id: string) => api.delete<{ deleted: true }>(path(id)),

  /** Multipart upload; `onProgress` receives the real fraction sent (0..1). */
  upload: (input: UploadDocumentInput, onProgress?: (fraction: number) => void) => {
    const body = new FormData();
    body.append('name', input.name);
    body.append('category', input.category);
    if (input.notes) body.append('notes', input.notes);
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

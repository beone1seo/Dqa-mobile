import { useCallback, useEffect, useRef, useState } from 'react';

import { documentsApi, type CustomerDocument, type DocumentCategory, type DocumentType } from '@/api/documents';
import type { PickedFile } from '@/features/documents/components/upload-form-parts';
import { documentNameFromFile } from '@/features/documents/pick-document-files';
import { errorMessage } from '@/features/documents/use-documents';

export type UploadItem = {
  key: string;
  file: PickedFile;
  name: string;
  category: DocumentCategory;
  docType: DocumentType | null;
  status: 'uploading' | 'failed' | 'done';
  /** 0..1, real bytes sent. */
  progress: number;
  error: string | null;
  /** The saved document (status done). */
  document: CustomerDocument | null;
};

let sequence = 0;

/**
 * New files attached in a review flow: each one is uploaded to "مستنداتي" with the existing
 * POST /api/documents (real progress), can be retried when it fails and removed from the selection
 * before sending. Only the ids of the uploaded documents are sent with the request / reply.
 */
export function useDocumentUploads() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const patch = useCallback((key: string, change: Partial<UploadItem>) => {
    if (!mounted.current) return;
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }, []);

  const upload = useCallback(
    async (item: UploadItem) => {
      patch(item.key, { status: 'uploading', progress: 0, error: null });
      try {
        const { document } = await documentsApi.upload(
          { name: item.name, category: item.category, ...(item.docType && { docType: item.docType }), file: item.file },
          (fraction) => patch(item.key, { progress: fraction }),
        );
        patch(item.key, { status: 'done', progress: 1, document });
      } catch (error) {
        patch(item.key, { status: 'failed', error: errorMessage(error, 'تعذر رفع الملف، تحقق من اتصالك بالإنترنت') });
      }
    },
    [patch],
  );

  const add = useCallback(
    (files: PickedFile[], options: { category: DocumentCategory; docType: DocumentType | null }) => {
      const created: UploadItem[] = files.map((file) => ({
        key: `upload-${++sequence}`,
        file,
        name: documentNameFromFile(file.name),
        category: options.category,
        docType: options.docType,
        status: 'uploading',
        progress: 0,
        error: null,
        document: null,
      }));
      setItems((current) => [...current, ...created]);
      for (const item of created) void upload(item);
    },
    [upload],
  );

  const retry = useCallback(
    (key: string) => {
      const item = items.find((candidate) => candidate.key === key);
      if (item && item.status === 'failed') void upload(item);
    },
    [items, upload],
  );

  /** Removes the file from this selection (an uploaded copy stays in "مستنداتي"). */
  const remove = useCallback((key: string) => setItems((current) => current.filter((item) => item.key !== key || item.status === 'uploading')), []);
  const reset = useCallback(() => setItems([]), []);

  const uploadedIds = items.flatMap((item) => (item.status === 'done' && item.document ? [item.document.id] : []));
  return {
    items,
    add,
    retry,
    remove,
    reset,
    uploadedIds,
    uploading: items.some((item) => item.status === 'uploading'),
    failed: items.filter((item) => item.status === 'failed').length,
  };
}

export type DocumentUploads = ReturnType<typeof useDocumentUploads>;

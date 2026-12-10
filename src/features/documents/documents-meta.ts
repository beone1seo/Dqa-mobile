import type { DocumentCategory } from '@/api/documents';
import type { IconName } from '@/design-system';

/**
 * Categories of the "مستنداتي" references (filter chips, card tags, upload form), in chip order.
 * Card tint follows the references: tax and identity documents on a peach circle, legal documents
 * on a light blue one.
 */
export const DOCUMENT_CATEGORIES: readonly { id: DocumentCategory; label: string; icon: IconName; tint: 'orange' | 'blue' }[] = [
  { id: 'tax', label: 'مستندات ضريبية', icon: 'receipt_long', tint: 'orange' },
  { id: 'legal', label: 'مستندات قانونية', icon: 'gavel', tint: 'blue' },
  { id: 'identity', label: 'هوية وتأسيس', icon: 'badge', tint: 'orange' },
];

export const categoryMeta = (id: DocumentCategory) => DOCUMENT_CATEGORIES.find((c) => c.id === id) ?? DOCUMENT_CATEGORIES[0]!;

/** Upload rules shown in the form; the backend checks them again (by the file's real content). */
export const ACCEPTED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const ACCEPTED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
/** Default limit until the server's own value (GET /documents/summary) is known. */
export const DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024;

/** 1258291 -> "1.2 MB", 860160 -> "840 KB" (Latin, as on the reference cards). */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / 1024 / 1024;
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
}

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** "12 مارس 2026" (Arabic month, Latin digits, as on the reference cards). */
export function formatUploadDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Name for a saved / previewed copy: the document name with its real extension. */
export function localFileName(name: string, extension: string): string {
  const base = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'document';
  return `${base}.${extension}`;
}

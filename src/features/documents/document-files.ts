import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { API_CONFIG, apiClient, CLIENT_PLATFORM } from '@/api';
import { documentsApi, type CustomerDocument as FullDocument } from '@/api/documents';
import { tokenStorage } from '@/features/auth/token-storage';

import { localFileName } from './documents-meta';

/**
 * Opening and saving documents. Files come only from the authenticated file endpoint
 * (/api/documents/:id/file, with the session's access token): there is no public or reusable file
 * URL. A temporary copy is kept in the app's private cache for the platform viewer; previous
 * copies are removed before each new one.
 */

/** Fields needed to open a document (a list item or a document attached to a review request). */
type CustomerDocument = Pick<FullDocument, 'id' | 'name' | 'extension' | 'mimeType' | 'size'>;

const IOS_UTI: Record<string, string> = { pdf: 'com.adobe.pdf', jpg: 'public.jpeg', png: 'public.png' };

const cacheRoot = () => new Directory(Paths.cache, 'documents');

/** Removes the copy kept in the private cache, if any (the account was deleted). Never throws. */
export function clearDocumentCache(): void {
  try {
    const root = cacheRoot();
    if (root.exists) root.delete();
  } catch {
    /* nothing cached, or no file system (web) */
  }
}

/** Downloads the file to the private cache. */
async function downloadToCache(doc: CustomerDocument, disposition: 'inline' | 'attachment'): Promise<File> {
  // Through the API client first: confirms the document still exists for this account and renews
  // an expired access token (the raw download below cannot refresh the session itself).
  await documentsApi.get(doc.id);
  const token = tokenStorage.getAccessToken();

  const root = cacheRoot();
  if (root.exists) root.delete();
  const folder = new Directory(root, doc.id);
  folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, localFileName(doc.name, doc.extension));

  const file = await File.downloadFileAsync(`${API_CONFIG.apiUrl}${documentsApi.filePath(doc.id, disposition)}`, target, {
    headers: { 'X-DQA-Client': CLIENT_PLATFORM, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    idempotent: true,
  });
  if (!file.exists || file.size !== doc.size) {
    if (file.exists) file.delete();
    throw new Error('تعذر تحميل المستند، حاول مرة أخرى');
  }
  return file;
}

/** Expo web: the file as a Blob through the API client (session cookie), opened or saved by the browser. */
async function openOnWeb(doc: CustomerDocument, disposition: 'inline' | 'attachment'): Promise<void> {
  const preview = disposition === 'inline' ? window.open('', '_blank') : null;
  try {
    const response = await apiClient.get<Blob>(documentsApi.filePath(doc.id, disposition), { responseType: 'blob', timeout: 120_000 });
    const url = URL.createObjectURL(new Blob([response.data], { type: doc.mimeType }));
    if (preview) preview.location.href = url;
    else {
      const link = document.createElement('a');
      link.href = url;
      link.download = localFileName(doc.name, doc.extension);
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    preview?.close();
    throw error;
  }
}

async function share(file: File, doc: CustomerDocument, dialogTitle: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('لا يوجد تطبيق على الجهاز لفتح هذا الملف');
  await Sharing.shareAsync(file.uri, { mimeType: doc.mimeType, UTI: IOS_UTI[doc.extension], dialogTitle });
}

/** "عرض المستند": Quick Look on iOS, the default viewer app on Android (share sheet as a fallback). */
export async function viewDocument(doc: CustomerDocument): Promise<void> {
  if (Platform.OS === 'web') return openOnWeb(doc, 'inline');
  const file = await downloadToCache(doc, 'inline');
  try {
    if (await file.canPreview({ mimeType: doc.mimeType })) {
      await file.preview({ title: doc.name, mimeType: doc.mimeType });
      return;
    }
  } catch {
    // No preview support (e.g. no viewer app): fall back to the share sheet below.
  }
  await share(file, doc, doc.name);
}

/**
 * "تحميل المستند": Android asks for a folder (Storage Access Framework) and writes the file there;
 * iOS opens the share sheet ("Save to Files"). Resolves `saved`, `shared` or `canceled`.
 */
export async function saveDocument(doc: CustomerDocument): Promise<'saved' | 'shared' | 'canceled'> {
  if (Platform.OS === 'web') {
    await openOnWeb(doc, 'attachment');
    return 'saved';
  }
  const file = await downloadToCache(doc, 'attachment');
  if (Platform.OS === 'android') {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      return 'canceled';
    }
    const target = folder.createFile(localFileName(doc.name, doc.extension), doc.mimeType);
    target.write(await file.bytes());
    return 'saved';
  }
  await share(file, doc, 'حفظ المستند');
  return 'shared';
}

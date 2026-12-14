import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { API_CONFIG, apiClient, CLIENT_PLATFORM } from '@/api';
import { reviewsApi, type ReviewFile } from '@/api/reviews';
import { tokenStorage } from '@/features/auth/token-storage';
import { localFileName } from '@/features/documents/documents-meta';

/**
 * Opening and saving the files DQA made available on a review request (reports, deliverables,
 * quotations). Same approach as the customer's own documents (features/documents/document-files):
 * only the authenticated stream (/api/review-requests/:id/files/:fileId, with the session's access
 * token), a temporary copy in the app's private cache, removed before each new one.
 */

const IOS_UTI: Record<string, string> = { pdf: 'com.adobe.pdf', jpg: 'public.jpeg', jpeg: 'public.jpeg', png: 'public.png' };

const cacheRoot = () => new Directory(Paths.cache, 'review-files');

/** Removes the copy kept in the private cache, if any (the account was deleted). Never throws. */
export function clearReviewFileCache(): void {
  try {
    const root = cacheRoot();
    if (root.exists) root.delete();
  } catch {
    /* nothing cached, or no file system (web) */
  }
}

async function downloadToCache(requestId: string, file: ReviewFile, disposition: 'inline' | 'attachment'): Promise<File> {
  // Through the API client first: confirms the request is still the customer's and renews an
  // expired access token (the raw download below cannot refresh the session itself).
  await reviewsApi.get(requestId);
  const token = tokenStorage.getAccessToken();

  const root = cacheRoot();
  if (root.exists) root.delete();
  const folder = new Directory(root, file.id);
  folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, localFileName(file.name, file.extension));

  const downloaded = await File.downloadFileAsync(`${API_CONFIG.apiUrl}${reviewsApi.filePath(requestId, file.id, disposition)}`, target, {
    headers: { 'X-DQA-Client': CLIENT_PLATFORM, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    idempotent: true,
  });
  if (!downloaded.exists || downloaded.size !== file.size) {
    if (downloaded.exists) downloaded.delete();
    throw new Error('تعذر تحميل الملف، حاول مرة أخرى');
  }
  return downloaded;
}

async function openOnWeb(requestId: string, file: ReviewFile, disposition: 'inline' | 'attachment'): Promise<void> {
  const preview = disposition === 'inline' ? window.open('', '_blank') : null;
  try {
    const response = await apiClient.get<Blob>(reviewsApi.filePath(requestId, file.id, disposition), { responseType: 'blob', timeout: 120_000 });
    const url = URL.createObjectURL(new Blob([response.data], { type: file.mimeType }));
    if (preview) preview.location.href = url;
    else {
      const link = document.createElement('a');
      link.href = url;
      link.download = localFileName(file.name, file.extension);
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    preview?.close();
    throw error;
  }
}

async function share(local: File, file: ReviewFile, dialogTitle: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('لا يوجد تطبيق على الجهاز لفتح هذا الملف');
  await Sharing.shareAsync(local.uri, { mimeType: file.mimeType, UTI: IOS_UTI[file.extension], dialogTitle });
}

/** "عرض": Quick Look on iOS, the default viewer app on Android (share sheet as a fallback). */
export async function viewReviewFile(requestId: string, file: ReviewFile): Promise<void> {
  if (Platform.OS === 'web') return openOnWeb(requestId, file, 'inline');
  const local = await downloadToCache(requestId, file, 'inline');
  try {
    if (await local.canPreview({ mimeType: file.mimeType })) {
      await local.preview({ title: file.name, mimeType: file.mimeType });
      return;
    }
  } catch {
    // No preview support: fall back to the share sheet below.
  }
  await share(local, file, file.name);
}

/** "تحميل": Android asks for a folder (SAF); iOS opens the share sheet ("Save to Files"). */
export async function saveReviewFile(requestId: string, file: ReviewFile): Promise<'saved' | 'shared' | 'canceled'> {
  if (Platform.OS === 'web') {
    await openOnWeb(requestId, file, 'attachment');
    return 'saved';
  }
  const local = await downloadToCache(requestId, file, 'attachment');
  if (Platform.OS === 'android') {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      return 'canceled';
    }
    const target = folder.createFile(localFileName(file.name, file.extension), file.mimeType);
    target.write(await local.bytes());
    return 'saved';
  }
  await share(local, file, 'حفظ الملف');
  return 'shared';
}

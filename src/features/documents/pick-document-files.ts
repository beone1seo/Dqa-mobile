import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

import { ACCEPTED_EXTENSIONS, ACCEPTED_MIME_TYPES } from './documents-meta';
import type { PickedFile } from './components/upload-form-parts';

/**
 * Opens the system file picker (several files) and checks each file's type and size, with the
 * same rules as the "إضافة مستند جديد" form (the backend checks the real content again).
 * Returns the accepted files and one Arabic message per rejected file.
 */
export async function pickDocumentFiles(maxBytes: number): Promise<{ files: PickedFile[]; rejected: string[] }> {
  const result = await DocumentPicker.getDocumentAsync({ type: ACCEPTED_MIME_TYPES, copyToCacheDirectory: true, multiple: true });
  if (result.canceled) return { files: [], rejected: [] };
  const files: PickedFile[] = [];
  const rejected: string[] = [];
  const maxMb = Math.round(maxBytes / 1024 / 1024);
  for (const asset of result.assets) {
    const extension = /\.([A-Za-z0-9]+)$/.exec(asset.name)?.[1]?.toLowerCase() ?? '';
    const mimeType = asset.mimeType ?? (extension === 'pdf' ? 'application/pdf' : extension === 'png' ? 'image/png' : 'image/jpeg');
    if (!ACCEPTED_MIME_TYPES.includes(mimeType) || (extension && !ACCEPTED_EXTENSIONS.includes(extension))) {
      rejected.push(`${asset.name}: نوع الملف غير مدعوم. الصيغ المدعومة: PDF وJPG وPNG`);
      continue;
    }
    const size = asset.size ?? asset.file?.size ?? 0;
    if (size > maxBytes) {
      rejected.push(`${asset.name}: حجم الملف يجب ألا يزيد عن ${maxMb} ميجابايت`);
      continue;
    }
    files.push({ uri: asset.uri, name: asset.name, size, mimeType, ...(Platform.OS === 'web' && asset.file ? { webFile: asset.file } : {}) });
  }
  return { files, rejected };
}

/** Document name from a file name: without extension or control characters, 2..80 characters. */
export function documentNameFromFile(fileName: string): string {
  const base = fileName
    .replace(/\.[A-Za-z0-9]+$/, '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/[_]+/g, ' ')
    .trim()
    .slice(0, 80)
    .trim();
  return base.length >= 2 ? base : `مستند ${base || 'جديد'}`.slice(0, 80);
}

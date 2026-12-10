import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { documentsApi, type CustomerDocument, type DocumentCategory, type DocumentType } from '@/api/documents';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { DOCS, TextAction } from '@/features/documents/components/document-parts';
import { CategorySelect } from '@/features/documents/components/upload-form-parts';
import { DEFAULT_MAX_FILE_BYTES, formatFileSize, formatUploadDate } from '@/features/documents/documents-meta';
import { pickDocumentFiles } from '@/features/documents/pick-document-files';
import { errorMessage } from '@/features/documents/use-documents';

import { DOCUMENT_TYPES } from '../reviews-meta';
import type { DocumentUploads } from '../use-document-uploads';
import { OptionSelect } from './option-select';
import { OutlinePill, ProgressBar } from './review-parts';

const PAGE_SIZE = 50;

/**
 * The customer's saved documents (GET /api/documents) as a multi-select list. Documents already
 * attached to the request (`exclude`) are not offered again.
 */
export function ExistingDocumentsPicker({
  selected,
  onToggle,
  exclude,
  disabled,
  onLoaded,
}: {
  selected: readonly string[];
  onToggle: (document: CustomerDocument) => void;
  exclude?: ReadonlySet<string>;
  disabled?: boolean;
  /** Documents known so far (e.g. for the summary step). */
  onLoaded?: (documents: CustomerDocument[]) => void;
}) {
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; items: CustomerDocument[]; page: number; totalPages: number; error: string | null; loadingMore: boolean }>({
    status: 'loading',
    items: [],
    page: 1,
    totalPages: 1,
    error: null,
    loadingMore: false,
  });
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'loading', error: null }));
    try {
      const page = await documentsApi.list({ page: 1, limit: PAGE_SIZE });
      setState({ status: 'ready', items: page.items, page: page.page, totalPages: page.totalPages, error: null, loadingMore: false });
      onLoadedRef.current?.(page.items);
    } catch (error) {
      setState((s) => ({ ...s, status: s.status === 'ready' ? 'ready' : 'error', error: errorMessage(error, 'تعذر تحميل مستنداتك، حاول مرة أخرى') }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadMore = async () => {
    if (state.loadingMore || state.page >= state.totalPages) return;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await documentsApi.list({ page: state.page + 1, limit: PAGE_SIZE });
      const known = new Set(state.items.map((item) => item.id));
      const items = [...state.items, ...next.items.filter((item) => !known.has(item.id))];
      setState((s) => ({ ...s, items, page: next.page, totalPages: next.totalPages, loadingMore: false }));
      onLoadedRef.current?.(items);
    } catch (error) {
      setState((s) => ({ ...s, loadingMore: false, error: errorMessage(error, 'تعذر تحميل المزيد من المستندات') }));
    }
  };

  if (state.status === 'loading') {
    return (
      <SkeletonGroup label="جارٍ تحميل مستنداتك" style={styles.list}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={styles.row}>
            <Skeleton width={22} height={22} radius={6} />
            <View style={styles.rowCopy}>
              <SkeletonText lineHeight={21} width="60%" />
              <SkeletonText lineHeight={18} width="40%" />
            </View>
          </View>
        ))}
      </SkeletonGroup>
    );
  }
  if (state.status === 'error') {
    return (
      <View style={styles.message}>
        <AppText style={styles.messageText}>{state.error}</AppText>
        <TextAction label="إعادة المحاولة" onPress={() => void load()} />
      </View>
    );
  }

  const items = exclude ? state.items.filter((item) => !exclude.has(item.id)) : state.items;
  if (!items.length) {
    return (
      <View style={styles.message}>
        <AppText style={styles.messageText}>{state.items.length ? 'كل مستنداتك المحفوظة مرفقة بهذا الطلب بالفعل.' : 'لا توجد مستندات محفوظة في حسابك بعد. ارفع مستنداً جديداً بالأسفل.'}</AppText>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {items.map((document) => {
        const checked = selected.includes(document.id);
        return (
          <Pressable
            key={document.id}
            disabled={disabled}
            onPress={() => onToggle(document)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled }}
            accessibilityLabel={document.name}
            style={({ pressed }) => [styles.row, checked && styles.rowChecked, pressed && styles.pressed]}>
            <View style={[styles.box, checked && styles.boxChecked]}>{checked && <Icon name="check" size={16} color="onPrimary" />}</View>
            <View style={styles.rowCopy}>
              <AppText numberOfLines={2} style={styles.name}>
                {document.name}
              </AppText>
              <AppText numberOfLines={1} style={styles.meta}>
                {`${document.docTypeLabel ?? document.categoryLabel} · ${document.fileType} · ${formatFileSize(document.size)} · ${formatUploadDate(document.uploadedAt)}`}
              </AppText>
            </View>
          </Pressable>
        );
      })}
      {!!state.error && <AppText style={styles.errorText}>{state.error}</AppText>}
      {state.page < state.totalPages &&
        (state.loadingMore ? <ActivityIndicator color={colors.accent} /> : <TextAction label="عرض المزيد من المستندات" onPress={() => void loadMore()} />)}
    </View>
  );
}

/**
 * New files for the request: category and optional type for the next files, the picker button
 * (several files), then each file with its progress bar, "إعادة المحاولة" on failure and remove.
 */
export function NewUploadsPanel({ uploads, disabled, maxFiles }: { uploads: DocumentUploads; disabled?: boolean; maxFiles: number }) {
  const [category, setCategory] = useState<DocumentCategory>('tax');
  const [docType, setDocType] = useState<DocumentType | null>(null);
  const [maxBytes, setMaxBytes] = useState(DEFAULT_MAX_FILE_BYTES);
  const [rejected, setRejected] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    documentsApi
      .summary()
      .then((summary) => active && setMaxBytes(summary.limits.maxFileBytes))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const pick = async () => {
    const { files, rejected: refused } = await pickDocumentFiles(maxBytes);
    const room = Math.max(0, maxFiles);
    const accepted = files.slice(0, room);
    const extra = files.length - accepted.length;
    setRejected([...refused, ...(extra > 0 ? [`يمكن إرفاق ${maxFiles} مستنداً إضافياً فقط في هذه المرة`] : [])]);
    if (accepted.length) uploads.add(accepted, { category, docType });
  };

  return (
    <View style={styles.panel}>
      <CategorySelect value={category} onChange={setCategory} disabled={disabled} />
      <OptionSelect label="نوع المستند" options={DOCUMENT_TYPES} value={docType} onChange={setDocType} optional disabled={disabled} placeholder="اختر نوع المستند" />
      <View style={styles.pickRow}>
        <OutlinePill
          label="رفع ملفات جديدة"
          icon="cloud_upload"
          disabled={disabled || maxFiles <= 0}
          onPress={() => {
            pick().catch(() => Alert.alert('تعذر فتح الملفات', 'حاول مرة أخرى.'));
          }}
        />
      </View>
      <AppText style={styles.hint}>{`PDF أو JPG أو PNG، بحد أقصى ${Math.round(maxBytes / 1024 / 1024)} MB للملف. تُحفظ الملفات أيضاً في مستنداتي.`}</AppText>
      {rejected.map((message) => (
        <AppText key={message} style={styles.errorText}>
          {message}
        </AppText>
      ))}
      {uploads.items.map((item) => (
        <View key={item.key} style={[styles.upload, item.status === 'failed' && styles.uploadFailed]}>
          <View style={styles.uploadTop}>
            <Icon name={item.file.mimeType === 'application/pdf' ? 'picture_as_pdf' : 'image'} size={20} color="accentStrong" />
            <View style={styles.rowCopy}>
              <AppText numberOfLines={1} style={[styles.name, styles.auto]}>
                {item.name}
              </AppText>
              <AppText numberOfLines={1} style={styles.meta}>
                {item.status === 'uploading'
                  ? `جارٍ الرفع… ${Math.round(item.progress * 100)}٪`
                  : item.status === 'done'
                    ? `تم الرفع · ${formatFileSize(item.file.size)}`
                    : 'تعذر الرفع'}
              </AppText>
            </View>
            {item.status === 'done' && <Icon name="check_circle" size={20} color="primaryStrong" />}
            {item.status !== 'uploading' && (
              <Pressable
                onPress={() => uploads.remove(item.key)}
                disabled={disabled}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`إزالة ${item.name}`}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                <Icon name="close" size={18} color="textSecondary" />
              </Pressable>
            )}
          </View>
          {item.status === 'uploading' && <ProgressBar value={item.progress} />}
          {item.status === 'failed' && (
            <View style={styles.failedRow}>
              <AppText style={[styles.errorText, styles.flex]}>{item.error}</AppText>
              <Pressable onPress={() => uploads.retry(item.key)} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
                <Icon name="refresh" size={16} color="accentStrong" />
                <AppText {...SINGLE_LINE_LABEL} style={styles.retryText}>
                  إعادة المحاولة
                </AppText>
              </Pressable>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  auto: { writingDirection: 'auto' },
  list: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  rowChecked: { borderColor: palette.navy700, backgroundColor: DOCS.page },
  rowCopy: { flex: 1, gap: 2 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  boxChecked: { backgroundColor: colors.primaryStrong, borderColor: colors.primaryStrong },
  name: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  meta: { fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  message: { alignItems: 'center', gap: 4, paddingVertical: spacing.sm },
  messageText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  errorText: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.danger },

  panel: { gap: spacing.sm },
  pickRow: { flexDirection: 'row' },
  hint: { fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  upload: { gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  uploadFailed: { borderColor: '#F0C4C0' },
  uploadTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconButton: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.chipMuted },
  failedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8 },
  retryText: { fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 18, color: colors.accentStrong },
});

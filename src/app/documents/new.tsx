import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiClientError } from '@/api';
import { documentsApi, type DocumentCategory, type DocumentType } from '@/api/documents';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { colors, pageGutter, radius, spacing } from '@/design-system';
import { DOCS, DocumentsHeader, PillButton } from '@/features/documents/components/document-parts';
import { documentNameError } from '@/features/documents/components/rename-document-dialog';
import { CategorySelect, FilePickerField, type PickedFile } from '@/features/documents/components/upload-form-parts';
import { ACCEPTED_EXTENSIONS, ACCEPTED_MIME_TYPES, DEFAULT_MAX_FILE_BYTES } from '@/features/documents/documents-meta';
import { announceDocumentSaved } from '@/features/documents/documents-events';
import { OptionSelect } from '@/features/reviews/components/option-select';
import { DOCUMENT_TYPES } from '@/features/reviews/reviews-meta';

type Errors = { name?: string | null; category?: string | null; file?: string | null; notes?: string | null };

const NOTES_MAX = 500;

/**
 * "إضافة مستند جديد" (reference 35), opened from "مستنداتي". The file is chosen with the system
 * picker, checked here for type and size, then uploaded to POST /api/documents (the backend checks
 * the real content again and records the document under the signed-in account). The button shows
 * the real upload progress; nothing is reported as saved before the server confirms it.
 */
export default function NewDocumentScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('tax');
  /** Optional: what the file is (used by review requests). */
  const [docType, setDocType] = useState<DocumentType | null>(null);
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState<number | null>(null);
  const [maxBytes, setMaxBytes] = useState(DEFAULT_MAX_FILE_BYTES);
  /** The server refuses uploads right now (private storage not ready): said before a file is picked. */
  const [uploadsOff, setUploadsOff] = useState(false);
  const mounted = useRef(true);

  // The server's own size limit (DOCUMENT_MAX_MB) for the hint and the local check.
  useEffect(() => {
    mounted.current = true;
    documentsApi
      .summary()
      .then((summary) => {
        if (!mounted.current) return;
        setMaxBytes(summary.limits.maxFileBytes);
        setUploadsOff(summary.uploadsAvailable === false);
      })
      .catch(() => undefined);
    return () => {
      mounted.current = false;
    };
  }, []);

  const uploading = progress !== null;
  const clear = (field: keyof Errors) => setErrors((current) => (current[field] ? { ...current, [field]: null } : current));
  const back = () => (router.canGoBack() ? router.back() : router.replace('/documents'));

  const pick = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ACCEPTED_MIME_TYPES, copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const extension = /\.([A-Za-z0-9]+)$/.exec(asset.name)?.[1]?.toLowerCase() ?? '';
    const mimeType = asset.mimeType ?? (extension === 'pdf' ? 'application/pdf' : extension === 'png' ? 'image/png' : 'image/jpeg');
    if (!ACCEPTED_MIME_TYPES.includes(mimeType) || (extension && !ACCEPTED_EXTENSIONS.includes(extension))) {
      setErrors((current) => ({ ...current, file: 'نوع الملف غير مدعوم. الصيغ المدعومة: PDF وJPG وPNG' }));
      return;
    }
    const size = asset.size ?? asset.file?.size ?? 0;
    if (size > maxBytes) {
      setErrors((current) => ({ ...current, file: `حجم الملف يجب ألا يزيد عن ${Math.round(maxBytes / 1024 / 1024)} ميجابايت` }));
      return;
    }
    setFile({ uri: asset.uri, name: asset.name, size, mimeType, ...(Platform.OS === 'web' && asset.file ? { webFile: asset.file } : {}) });
    clear('file');
  };

  const save = async () => {
    const next: Errors = {
      name: documentNameError(name),
      file: file ? null : 'اختر ملف المستند',
      notes: notes.trim().length > NOTES_MAX ? `الملاحظات يجب ألا تزيد عن ${NOTES_MAX} حرف` : null,
    };
    setErrors(next);
    if (next.name || next.file || next.notes || !file) return;

    setProgress(0);
    try {
      await documentsApi.upload({ name: name.trim(), category, notes: notes.trim() || undefined, ...(docType && { docType }), file }, (fraction) => mounted.current && setProgress(fraction));
      if (!mounted.current) return;
      announceDocumentSaved('تم حفظ المستند');
      back();
    } catch (error) {
      if (!mounted.current) return;
      setProgress(null);
      if (isApiClientError(error) && Object.keys(error.fieldErrors).length) {
        const fields = error.fieldErrors;
        setErrors({ name: fields.name ?? null, category: fields.category ?? null, file: fields.file ?? null, notes: fields.notes ?? null });
        if (!fields.name && !fields.category && !fields.file && !fields.notes) Alert.alert('تعذر حفظ المستند', error.message);
      } else {
        Alert.alert('تعذر حفظ المستند', isApiClientError(error) ? error.message : 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.');
      }
    }
  };

  const percent = progress === null ? 0 : Math.round(progress * 100);
  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="إضافة مستند جديد" subtitle="ارفع ملفاتك بصيغة PDF أو صورة بسهولة وأمان" onBack={back} />
      </View>
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <TextField
            label="اسم المستند"
            placeholder="مثال: شهادة القيمة المضافة"
            value={name}
            onChangeText={(value) => {
              setName(value);
              clear('name');
            }}
            error={errors.name}
            maxLength={80}
            disabled={uploading}
            returnKeyType="next"
          />
          <CategorySelect
            value={category}
            onChange={(value) => {
              setCategory(value);
              clear('category');
            }}
            error={errors.category}
            disabled={uploading}
          />
          <OptionSelect label="نوع المستند" options={DOCUMENT_TYPES} value={docType} onChange={setDocType} optional disabled={uploading} placeholder="اختر نوع المستند" />
          <FilePickerField file={file} maxBytes={maxBytes} onPick={() => void pick()} error={errors.file} disabled={uploading} />
          <TextArea
            label="وصف أو ملاحظات (اختياري)"
            placeholder="أضف أي ملاحظات حول المستند أو تاريخ الانتهاء…"
            value={notes}
            onChangeText={(value) => {
              setNotes(value);
              clear('notes');
            }}
            error={errors.notes}
            maxLength={NOTES_MAX}
            minLines={3}
            disabled={uploading}
          />
          {uploadsOff && (
            <View style={styles.unavailable} accessibilityRole="alert">
              <Icon name="error" size={18} color="accentStrong" />
              <AppText variant="caption" color="textPrimary" style={styles.unavailableText}>
                رفع المستندات غير متاح حاليًا، حاول مرة أخرى لاحقًا. مستنداتك المحفوظة متاحة كالمعتاد.
              </AppText>
            </View>
          )}
        </View>
      </KeyboardAwareScrollView>
      {/* Pinned under the form: always visible, whatever the form's height (file chosen, long notes). */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
        <View style={styles.actions}>
          <PillButton
            label={uploading ? `جارٍ رفع المستند… ${percent}٪` : 'حفظ المستند'}
            icon="save"
            loading={uploading}
            disabled={uploadsOff}
            onPress={() => void save()}
          />
        </View>
      </View>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  unavailable: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#F5C2B0',
    backgroundColor: '#FFEDE8',
  },
  unavailableText: { flex: 1, lineHeight: 19 },
  top: { backgroundColor: colors.background, zIndex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  actions: { flexDirection: 'row' },
  footer: {
    paddingHorizontal: pageGutter - 4,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
});

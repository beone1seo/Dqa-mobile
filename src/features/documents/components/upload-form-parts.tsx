import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { DocumentCategory } from '@/api/documents';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';

import { DOCUMENT_CATEGORIES, formatFileSize } from '../documents-meta';
import { DOCS } from './document-parts';

/** "نوع المستند / التصنيف" (reference 35): muted field that opens the category options below it. */
export function CategorySelect({ value, onChange, error, disabled }: { value: DocumentCategory; onChange: (value: DocumentCategory) => void; error?: string | null; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const current = DOCUMENT_CATEGORIES.find((c) => c.id === value);
  return (
    <View>
      <AppText variant="fieldLabel" color="textLabel" style={styles.label}>
        نوع المستند / التصنيف
      </AppText>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`نوع المستند: ${current?.label ?? ''}`}
        accessibilityState={{ expanded: open, disabled }}
        style={[styles.select, { borderColor: error ? colors.danger : open ? colors.fieldBorderFocus : colors.fieldBorder }]}>
        <AppText {...SINGLE_LINE_LABEL} style={styles.selectText}>
          {current?.label}
        </AppText>
        <Icon name="expand_more" size={20} color="textSecondary" />
      </Pressable>
      {open && (
        <View style={styles.options} accessibilityRole="radiogroup">
          {DOCUMENT_CATEGORIES.map((category) => {
            const selected = category.id === value;
            return (
              <Pressable
                key={category.id}
                onPress={() => {
                  onChange(category.id);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}>
                <AppText {...SINGLE_LINE_LABEL} style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {category.label}
                </AppText>
                {selected && <Icon name="check" size={18} color="fieldIcon" />}
              </Pressable>
            );
          })}
        </View>
      )}
      {!!error && (
        <AppText variant="caption" color="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

export type PickedFile = { uri: string; name: string; size: number; mimeType: string; webFile?: Blob };

/**
 * "ملف المستند" (reference 35): dashed area that opens the system file picker; once a file is
 * chosen it shows its name and size with "تغيير الملف". Dragging files does not exist on phones,
 * so only the tap instruction is shown.
 */
export function FilePickerField({
  file,
  maxBytes,
  onPick,
  error,
  disabled,
}: {
  file: PickedFile | null;
  maxBytes: number;
  onPick: () => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const maxMb = Math.round(maxBytes / 1024 / 1024);
  return (
    <View>
      <AppText variant="fieldLabel" color="textLabel" style={styles.label}>
        ملف المستند
      </AppText>
      <Pressable
        onPress={onPick}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={file ? `الملف المختار: ${file.name}. اضغط لتغيير الملف` : 'اختيار ملف المستند'}
        style={({ pressed }) => [styles.drop, error && styles.dropError, pressed && styles.pressed]}>
        <View style={styles.dropIcon}>
          <Icon name={file ? (file.mimeType === 'application/pdf' ? 'picture_as_pdf' : 'image') : 'cloud_upload'} size={22} color="accentStrong" />
        </View>
        {file ? (
          <>
            <AppText numberOfLines={2} style={[styles.dropTitle, styles.fileName]}>
              {file.name}
            </AppText>
            <AppText style={styles.dropCaption}>{formatFileSize(file.size)}</AppText>
            <AppText {...SINGLE_LINE_LABEL} style={styles.change}>
              تغيير الملف
            </AppText>
          </>
        ) : (
          <>
            <AppText style={styles.dropTitle}>اضغط لاختيار ملف</AppText>
            <AppText style={styles.dropCaption}>{`الصيغ المدعومة: PDF وJPG وPNG، بحد أقصى ${maxMb} MB`}</AppText>
          </>
        )}
      </Pressable>
      {!!error && (
        <AppText variant="caption" color="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  error: { marginTop: 4 },
  pressed: { opacity: 0.75 },

  select: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: DOCS.page,
  },
  selectText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  options: {
    marginTop: 6,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    boxShadow: '0 6px 18px rgba(8, 26, 51, 0.10)',
  },
  option: { height: 42, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 14 },
  optionSelected: { backgroundColor: DOCS.page },
  optionText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 20, color: colors.textPrimary },
  optionTextSelected: { fontFamily: fontFamily.arabic[700] },

  drop: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.slate400,
    backgroundColor: colors.background,
  },
  dropError: { borderColor: colors.danger },
  dropIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DOCS.peach,
    marginBottom: spacing.xxs,
  },
  dropTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  // File names are often Latin: let the text pick its own direction.
  fileName: { writingDirection: 'auto' },
  dropCaption: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  change: { marginTop: 2, fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 18, color: colors.accentStrong },
});

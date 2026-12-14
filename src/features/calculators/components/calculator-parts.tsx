import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { LogoMark } from '@/components/ui/brand-logo';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { toIconName } from '@/features/services/service-catalog';

/** Shared pieces of the "الآلة الحاسبة" screens (same look as "أسعارنا"). */

export const PAGE_BACKGROUND = palette.gray50;
export const BORDER = 'rgba(214, 227, 255, 0.7)';
export const NAVY_TINT = '#D6E3FF';
export const ORANGE_TINT = '#FFEDE8';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Header: back, title, DQA mark. */
export function ScreenHeader({ title, top }: { title: string; top: number }) {
  return (
    <View style={[styles.header, { paddingTop: top + 10 }]}>
      <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="رجوع" style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
        <Icon name="arrow_forward" size={18} direction="ltr" />
      </Pressable>
      <AppText style={styles.headerTitle} {...SINGLE_LINE_LABEL} accessibilityRole="header">
        {title}
      </AppText>
      <View style={styles.headerEnd}>
        <LogoMark size={24} tone="dark" />
      </View>
    </View>
  );
}

/** White card of one calculator: icon tile, title, description, then its body. */
export function ToolCard({ icon, title, description, children }: { icon: string; title: string; description?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.cardIcon}>
          <Icon name={toIconName(icon)} size={20} color="accentStrong" />
        </View>
        <View style={styles.cardCopy}>
          <AppText style={styles.cardTitle} accessibilityRole="header">
            {title}
          </AppText>
          {!!description && <AppText style={styles.cardDescription}>{description}</AppText>}
        </View>
      </View>
      {children}
    </View>
  );
}

/** Message shown instead of a calculator disabled in the Dashboard. */
export function Unavailable() {
  return (
    <View style={styles.notice}>
      <Icon name="info" size={18} color="textSecondary" />
      <AppText style={styles.noticeText}>هذه الحاسبة غير متاحة حالياً.</AppText>
    </View>
  );
}

/**
 * Field that opens its options below it (as "نوع المستند" in the documents upload form): the app has
 * no native picker, and the options are long Arabic labels that must wrap, never be clipped.
 */
export function OptionSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'اختر',
  error,
  disabled,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
  placeholder?: string;
  error?: string | null;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.id === value);
  return (
    <View>
      <AppText variant="fieldLabel" color="textLabel" style={styles.label}>
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        accessibilityState={{ expanded: open, disabled: !!disabled }}
        style={[styles.select, { borderColor: error ? colors.danger : open ? colors.fieldBorderFocus : colors.fieldBorder }]}>
        <AppText style={[styles.selectText, !current && styles.placeholder]}>{current?.label ?? placeholder}</AppText>
        <View style={open ? styles.chevronOpen : undefined}>
          <Icon name="expand_more" size={20} color="textSecondary" />
        </View>
      </Pressable>
      {open && (
        <View style={styles.options} accessibilityRole="radiogroup">
          {options.map((option) => {
            const selected = option.id === value;
            return (
              <Pressable
                key={option.id}
                onPress={() => {
                  onChange(option.id);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}>
                <AppText style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</AppText>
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

export type ResultRow = { label: string; value: string; strong?: boolean };

/** Result box: label / value rows; the last (strong) row is the answer. */
export function ResultRows({ rows }: { rows: ResultRow[] }) {
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      {rows.map((row, index) => (
        <View key={`${row.label}-${index}`} style={[styles.resultRow, index < rows.length - 1 && styles.resultDivider]}>
          <AppText style={styles.resultLabel}>{row.label}</AppText>
          <AppText style={[styles.resultValue, row.strong && styles.resultStrong]}>{row.value}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Error of a calculation that is not about one field (network, disabled meanwhile...). */
export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={[styles.notice, styles.noticeDanger]} accessibilityLiveRegion="polite">
      <Icon name="warning" size={18} color="danger" />
      <AppText style={[styles.noticeText, styles.noticeTextDanger]}>{message}</AppText>
    </View>
  );
}

/** Chip that marks an output still pending the office's approval. */
export function PendingBadge() {
  return (
    <View style={styles.pendingBadge}>
      <Icon name="schedule" size={14} color="accentStrong" />
      <AppText {...SINGLE_LINE_LABEL} style={styles.pendingText}>
        قيد الاعتماد
      </AppText>
    </View>
  );
}

export const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: PAGE_BACKGROUND },
  pressed: { opacity: 0.7 },
  headerTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: colors.textPrimary, textAlign: 'center' },
  headerEnd: { width: 36, alignItems: 'flex-end', justifyContent: 'center' },

  card: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER, padding: spacing.md, gap: spacing.md },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  cardIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE_TINT },
  cardCopy: { flex: 1, gap: 2 },
  cardTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },
  cardDescription: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },

  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, backgroundColor: PAGE_BACKGROUND },
  noticeText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  noticeDanger: { backgroundColor: '#FDECEC' },
  noticeTextDanger: { color: colors.danger },

  label: { marginBottom: 6 },
  select: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  selectText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  placeholder: { color: colors.textSecondary },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  options: { marginTop: 6, borderWidth: 1, borderColor: BORDER, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.background },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 12, paddingVertical: 11, minHeight: 44 },
  optionSelected: { backgroundColor: ORANGE_TINT },
  optionText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 20, color: colors.textPrimary },
  optionTextSelected: { fontFamily: fontFamily.arabic[700] },
  error: { marginTop: 4 },

  result: { borderRadius: radius.md, backgroundColor: PAGE_BACKGROUND, borderWidth: 1, borderColor: BORDER, paddingHorizontal: spacing.md },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: 11 },
  resultDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(214, 227, 255, 0.6)' },
  resultLabel: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  resultValue: { flexShrink: 1, maxWidth: '55%', fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary, textAlign: 'left' },
  resultStrong: { fontSize: 15, lineHeight: 23, color: palette.orange700 },

  pendingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: ORANGE_TINT, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pendingText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 17, color: palette.orange700 },
});

import { memo, useRef, type ReactNode } from 'react';
import { ActivityIndicator, I18nManager, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';

import { formatFileSize } from '../documents-meta';

/** Shared surfaces of the "مستنداتي" references. */
export const DOCS = {
  page: '#F4F6FA',
  cardBorder: '#E3E9F4',
  peach: '#FDEEE6',
  sky: '#E3ECFF',
  chipMuted: '#F1F4F9',
} as const;

// ---------------------------------------------------------------- header

/**
 * White top bar (references مستنداتي / 34 / 35): back button on the start side (right), centred
 * title with its subtitle, DQA mark on the end side.
 */
export const DocumentsHeader = memo(function DocumentsHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerSide}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={8} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Icon name="arrow_forward" size={18} direction="ltr" />
          </Pressable>
        </View>
        <AppText {...SINGLE_LINE_LABEL} accessibilityRole="header" style={styles.headerTitle}>
          {title}
        </AppText>
        <View style={[styles.headerSide, styles.headerEnd]}>
          <LogoMark size={26} tone="dark" />
        </View>
      </View>
      {!!subtitle && <AppText style={styles.headerSubtitle}>{subtitle}</AppText>}
    </View>
  );
});

// ---------------------------------------------------------------- summary card

/** Navy banner of an account without documents (reference مستنداتي 1). */
export const DocumentsEmptyBanner = memo(function DocumentsEmptyBanner() {
  return (
    <View style={styles.summary} accessible accessibilityLabel="0 مستند محفوظ">
      <View style={styles.summaryGlow} pointerEvents="none" />
      <View style={styles.summaryIcon}>
        <Icon name="folder_open" size={22} color="fieldIcon" />
      </View>
      <View style={styles.summaryCopy}>
        <View style={styles.summaryCountRow}>
          <AppText style={styles.summaryCount}>0</AppText>
          <AppText style={styles.summaryLabel}>مستند محفوظ</AppText>
        </View>
        <AppText style={styles.summaryText}>مساحتك الخاصة جاهزة لحفظ ملفاتك</AppText>
      </View>
    </View>
  );
});

/** Introduction and the account's real figures (GET /documents/summary), as on the website. */
export const DocumentsOverview = memo(function DocumentsOverview({ total, totalBytes }: { total: number; totalBytes: number }) {
  return (
    <>
      <View style={styles.intro}>
        <View style={styles.introHead}>
          <AppText style={styles.introTitle}>مستنداتي</AppText>
          <View style={styles.securedBadge}>
            <AppText {...SINGLE_LINE_LABEL} style={styles.securedText}>
              مؤمّن ومشفّر
            </AppText>
          </View>
        </View>
        <AppText style={styles.introText}>احتفظ بمستندات شركتك وملفاتك الضريبية والقانونية في مكان واحد للوصول السريع ومشاركتها مع فريق دقة.</AppText>
      </View>
      <View style={styles.metrics}>
        <Metric dark label="إجمالي المستندات" icon="folder_managed" value={String(total)} />
        <Metric label="المساحة المستخدمة" icon="cloud_done" value={totalBytes ? formatFileSize(totalBytes) : '0 KB'} />
      </View>
    </>
  );
});

function Metric({ label, icon, value, dark = false }: { label: string; icon: IconName; value: string; dark?: boolean }) {
  return (
    <View style={[styles.metric, dark && styles.metricDark]} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.metricIcon, dark && styles.metricIconDark]}>
        <Icon name={icon} size={22} color={dark ? 'fieldIcon' : 'primaryStrong'} />
      </View>
      <AppText style={[styles.metricLabel, dark && styles.metricLabelDark]}>{label}</AppText>
      <AppText {...SINGLE_LINE_LABEL} style={[styles.metricValue, dark && styles.metricValueDark]}>
        {value}
      </AppText>
    </View>
  );
}

// ---------------------------------------------------------------- buttons

/** Orange pill call to action of the references ("إضافة مستند جديد", "حفظ المستند"). */
export function PillButton({ label, icon, onPress, loading = false, disabled = false }: { label: string; icon: IconName; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const inactive = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed, disabled && !loading && styles.disabled]}>
      {loading ? <ActivityIndicator color={colors.textPrimary} /> : <Icon name={icon} size={20} color="textPrimary" />}
      <AppText {...SINGLE_LINE_LABEL} style={styles.pillText}>
        {label}
      </AppText>
    </Pressable>
  );
}

// ---------------------------------------------------------------- filter chips

/** One-choice filter ("الكل" first): documents by category, requests by kind; the selected chip is navy. */
export function FilterChips<T extends string>({ items, value, onChange }: { items: readonly { value: T | null; label: string }[]; value: T | null; onChange: (value: T | null) => void }) {
  const scroll = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityRole="tablist"
      // RTL comes from the layout direction (not native RTL), so the scroll view opens at its left
      // edge: start it at the right end, where "الكل" is (reference 34).
      onContentSizeChange={() => {
        if (placed.current || I18nManager.isRTL) return;
        placed.current = true;
        scroll.current?.scrollToEnd({ animated: false });
      }}>
      {items.map((item) => {
        const selected = value === item.value;
        return (
          <Pressable
            key={item.value ?? 'all'}
            onPress={() => onChange(item.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
            <AppText {...SINGLE_LINE_LABEL} style={[styles.chipText, selected && styles.chipTextSelected]}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- states

/** Large white card of reference مستنداتي 1 (no documents yet). */
export function DocumentsEmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Icon name="note_add" size={30} color="accentStrong" />
      </View>
      <AppText style={styles.emptyTitle} accessibilityRole="header">
        لسه مفيش مستندات
      </AppText>
      <AppText style={styles.emptyText}>ابدأ بإضافة مستنداتك (مثل البطاقة الضريبية، السجل التجاري، وعقد التأسيس) علشان تقدر ترجع لها بسهولة في أي وقت.</AppText>
      <View style={styles.emptyAction}>
        <PillButton label="إضافة أول مستند" icon="add_circle" onPress={onAdd} />
      </View>
    </View>
  );
}

/** Centred message with an optional action (errors, sign-in prompt, empty category). */
export function DocumentsMessage({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.message}>
      <View style={styles.messageIcon}>
        <Icon name={icon} size={26} color="textPrimary" />
      </View>
      <AppText style={styles.emptyTitle}>{title}</AppText>
      {!!text && <AppText style={styles.emptyText}>{text}</AppText>}
      {action}
    </View>
  );
}

/** Text link styled like the app's retry actions. */
export function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}>
      <AppText {...SINGLE_LINE_LABEL} style={styles.textActionLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Contextual first-load placeholder: introduction, figures, actions row, chips and document cards. */
export function DocumentsScreenSkeleton({ cards = 4, withHeader = true }: { cards?: number; withHeader?: boolean }) {
  return (
    <SkeletonGroup label="جارٍ تحميل مستنداتك" style={styles.skeleton}>
      {withHeader && (
        <>
          <View style={styles.intro}>
            <SkeletonText lineHeight={28} width="40%" />
            <SkeletonText lineHeight={21} lines={2} lastLineWidth="60%" />
          </View>
          <View style={styles.metrics}>
            <Skeleton height={122} radius={radius.lg} style={styles.metricSkeleton} />
            <Skeleton height={122} radius={radius.lg} style={styles.metricSkeleton} />
          </View>
          <Skeleton height={48} radius={radius.pill} />
          <View style={styles.chips}>
            {[56, 110, 110, 96].map((width, index) => (
              <Skeleton key={index} width={width} height={34} radius={radius.pill} />
            ))}
          </View>
        </>
      )}
      {Array.from({ length: cards }, (_, index) => (
        <DocumentCardSkeleton key={index} />
      ))}
    </SkeletonGroup>
  );
}

export function DocumentCardSkeleton() {
  return (
    <View style={styles.cardSkeleton}>
      <Skeleton width={44} height={44} radius={12} />
      <View style={styles.cardSkeletonCopy}>
        <SkeletonText lineHeight={22} width="55%" />
        <SkeletonText lineHeight={20} width="75%" />
        <SkeletonText lineHeight={18} width="40%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },

  header: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    boxShadow: '0 2px 10px rgba(8, 26, 51, 0.05)',
    zIndex: 1,
  },
  headerRow: { height: 44, flexDirection: 'row', alignItems: 'center' },
  headerSide: { width: 44 },
  headerEnd: { alignItems: 'flex-end' },
  back: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: colors.textPrimary },
  headerSubtitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textSecondary },

  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: palette.navy700,
    overflow: 'hidden',
    boxShadow: '0 8px 20px rgba(8, 26, 51, 0.18)',
  },
  summaryGlow: { position: 'absolute', left: -40, top: -40, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  summaryCopy: { flex: 1, gap: 2 },
  summaryCountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  summaryCount: { fontFamily: fontFamily.latin[800], fontSize: 28, lineHeight: 34, color: colors.textInverse },
  summaryLabel: { fontFamily: fontFamily.arabic[600], fontSize: 13.5, lineHeight: 20, color: colors.textInverse },
  summaryText: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textInverseMuted },

  intro: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  introHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  introTitle: { fontFamily: fontFamily.arabic[700], fontSize: 19, lineHeight: 30, color: palette.navy700 },
  introText: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  securedBadge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: DOCS.peach },
  securedText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 18, color: colors.accentStrong },
  metrics: { flexDirection: 'row', gap: spacing.sm },
  metric: { flex: 1, gap: 2, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  metricDark: { backgroundColor: palette.navy700, borderColor: palette.navy700 },
  metricIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4, backgroundColor: palette.blue100 },
  metricIconDark: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  metricLabel: { fontFamily: fontFamily.arabic[600], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  metricLabelDark: { color: palette.blue100 },
  metricValue: { fontFamily: fontFamily.latin[800], fontSize: 22, lineHeight: 30, color: palette.navy700 },
  metricValueDark: { color: colors.textInverse },
  metricSkeleton: { flex: 1 },

  pill: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: palette.orange400,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  pillText: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 22, color: colors.textPrimary },

  chips: { flexDirection: 'row', gap: spacing.xs, paddingVertical: 2 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: palette.navy700, borderColor: palette.navy700 },
  chipText: { fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 18, color: colors.textPrimary },
  chipTextSelected: { fontFamily: fontFamily.arabic[700], color: colors.textInverse },

  emptyCard: {
    minHeight: 420,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DOCS.peach,
    marginBottom: spacing.xs,
  },
  emptyTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 18, lineHeight: 28, color: colors.textPrimary },
  emptyText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  emptyAction: { alignSelf: 'stretch', flexDirection: 'row', marginTop: spacing.sm },

  message: { alignItems: 'center', gap: 6, paddingVertical: spacing.xxl, paddingHorizontal: spacing.md },
  messageIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DOCS.chipMuted,
    marginBottom: spacing.xxs,
  },
  textAction: { marginTop: spacing.xs, paddingVertical: 6, paddingHorizontal: spacing.md },
  textActionLabel: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 20, color: colors.accentStrong },

  skeleton: { gap: spacing.sm },
  cardSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  cardSkeletonCopy: { flex: 1, gap: 4 },
});

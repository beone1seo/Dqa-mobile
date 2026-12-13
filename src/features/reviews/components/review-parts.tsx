import { memo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';
import { DOCS } from '@/features/documents/components/document-parts';

import { statusTone } from '../reviews-meta';

/** Shared pieces of the request screens (list, details, new request). */

// ---------------------------------------------------------------- status

export const StatusBadge = memo(function StatusBadge({ status, label }: { status: string; label: string }) {
  const tone = statusTone(status);
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <AppText {...SINGLE_LINE_LABEL} style={[styles.badgeText, { color: tone.text }]}>
        {label}
      </AppText>
    </View>
  );
});

/** "مطلوب إجراء منك": the request waits for the customer (information request, quotation). */
export function ActionRequiredTag() {
  return (
    <View style={styles.actionTag}>
      <Icon name="notification_important" size={14} color="accentStrong" />
      <AppText {...SINGLE_LINE_LABEL} style={styles.actionTagText}>
        مطلوب إجراء منك
      </AppText>
    </View>
  );
}

/** First-load placeholder of the details screen: header card and sections. */
export function RequestDetailSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الطلب" style={styles.skeleton}>
      <View style={styles.section}>
        <SkeletonText lineHeight={26} width="45%" />
        <SkeletonText lineHeight={22} width="70%" />
        <Skeleton width={120} height={24} radius={radius.pill} />
      </View>
      {[3, 2, 2].map((lines, index) => (
        <View key={index} style={styles.section}>
          <SkeletonText lineHeight={22} width="35%" />
          <SkeletonText lineHeight={20} lines={lines} lastLineWidth="50%" />
        </View>
      ))}
    </SkeletonGroup>
  );
}

// ---------------------------------------------------------------- layout

/** White card with a heading (details sections, form steps). */
export function SectionCard({ title, icon, children, highlight = false }: { title: string; icon?: IconName; children: ReactNode; highlight?: boolean }) {
  return (
    <View style={[styles.section, highlight && styles.sectionHighlight]}>
      <View style={styles.sectionHead}>
        {icon && <Icon name={icon} size={18} color="accentStrong" />}
        <AppText accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </AppText>
      </View>
      {children}
    </View>
  );
}

/** Label / value row of the details and summary screens. */
export function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <AppText style={styles.infoLabel}>{label}</AppText>
      <AppText style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

/** Outlined pill (secondary action next to the orange PillButton). */
export function OutlinePill({ label, icon, onPress, disabled = false, loading = false, danger = false }: { label: string; icon: IconName; onPress: () => void; disabled?: boolean; loading?: boolean; danger?: boolean }) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.outline, danger && styles.outlineDanger, pressed && styles.pressed, disabled && !loading && styles.disabled]}>
      {loading ? <ActivityIndicator color={danger ? colors.danger : colors.textPrimary} /> : <Icon name={icon} size={18} color={danger ? 'danger' : 'textPrimary'} />}
      <AppText {...SINGLE_LINE_LABEL} style={[styles.outlineText, danger && styles.outlineTextDanger]}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Inline error box (form-level / action errors). */
export function ErrorNote({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View style={styles.errorNote} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="error" size={18} color="danger" />
      <AppText style={styles.errorText}>{message}</AppText>
    </View>
  );
}

/** Thin progress bar (uploads). */
export function ProgressBar({ value }: { value: number }) {
  return (
    <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={[styles.progressFill, { width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
  skeleton: { gap: spacing.sm },

  badge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, maxWidth: 200 },
  badgeText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 18 },
  actionTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: DOCS.peach,
  },
  actionTagText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 18, color: colors.accentStrong },

  section: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  sectionHighlight: { borderColor: '#F8CDB4', backgroundColor: '#FFF9F5' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },

  infoRow: { gap: 2 },
  infoLabel: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  infoValue: { fontFamily: fontFamily.arabic[600], fontSize: 14, lineHeight: 21, color: colors.textPrimary, writingDirection: 'auto' },

  outline: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  outlineDanger: { borderColor: '#F0C4C0' },
  outlineText: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: colors.textPrimary },
  outlineTextDanger: { color: colors.danger },

  errorNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: '#FDECEA',
  },
  errorText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 20, color: colors.danger },

  progressTrack: { height: 6, borderRadius: 3, backgroundColor: DOCS.chipMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: palette.orange400 },
});

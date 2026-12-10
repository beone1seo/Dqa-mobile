import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, radius, spacing } from '@/design-system';

/** A content page could not be loaded (first load): message and retry. */
export function PageError({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <View style={styles.message}>
      <View style={styles.messageIcon}>
        <Icon name="error" size={26} color="textPrimary" />
      </View>
      <AppText style={styles.messageTitle}>تعذر تحميل الصفحة</AppText>
      {!!message && <AppText style={styles.messageText}>{message}</AppText>}
      <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
        <Icon name="refresh" size={18} color="accent" />
        <AppText {...SINGLE_LINE_LABEL} style={styles.retryLabel}>
          إعادة المحاولة
        </AppText>
      </Pressable>
    </View>
  );
}

/** First-load placeholder of a white section card (title + a few text lines). */
function CardSkeleton({ lines, withIcon }: { lines: number; withIcon?: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        {withIcon && <Skeleton width={36} height={36} radius={radius.sm} />}
        <SkeletonText lineHeight={22} width="55%" style={styles.flex} />
      </View>
      <SkeletonText lineHeight={22} lines={lines} />
    </View>
  );
}

/** Terms / Privacy first load: navy document banner, then section cards. */
export function LegalPageSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الصفحة" style={styles.group}>
      <Skeleton height={78} radius={14} />
      {[2, 3, 2, 2].map((lines, index) => (
        <CardSkeleton key={index} lines={lines} />
      ))}
    </SkeletonGroup>
  );
}

/** "من نحن" first load: hero, a content card, feature cards. */
export function AboutPageSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الصفحة" style={styles.aboutGroup}>
      <Skeleton height={200} radius={radius.lg} />
      <CardSkeleton lines={4} withIcon />
      <SkeletonText lineHeight={32} width="65%" />
      {[0, 1, 2].map((index) => (
        <CardSkeleton key={index} lines={3} withIcon />
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: 12 },
  aboutGroup: { gap: spacing.lg },
  card: {
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E6EBF3',
    backgroundColor: colors.background,
    gap: spacing.xs,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  message: { alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.lg, gap: spacing.xs },
  messageIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    marginBottom: spacing.xs,
  },
  messageTitle: { fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: colors.textPrimary, textAlign: 'center' },
  messageText: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary, textAlign: 'center' },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.xs, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.sm },
  retryLabel: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: colors.accent },
  pressed: { opacity: 0.6 },
});

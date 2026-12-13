import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { MyRequest } from '@/api/requests';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, radius, spacing, type IconName } from '@/design-system';
import { DOCS } from '@/features/documents/components/document-parts';
import { relativeTime } from '@/features/notifications/format';
import { ActionRequiredTag, StatusBadge } from '@/features/reviews/components/review-parts';

const ICONS: Record<string, IconName> = { questionnaire: 'assignment', documents: 'fact_check', contact: 'chat' };

/** One entry of "طلباتي": a service request, a document review or a contact message. */
export const RequestCard = memo(function RequestCard({ item, onPress }: { item: MyRequest; onPress: (item: MyRequest) => void }) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}، ${item.sourceLabel}، ${item.statusLabel}${item.awaitingCustomer ? '، مطلوب إجراء منك' : ''}`}
      style={({ pressed }) => [styles.card, item.awaitingCustomer && styles.cardAction, pressed && styles.pressed]}>
      <View style={styles.icon}>
        <Icon name={ICONS[item.source] ?? 'assignment'} size={22} color="primaryStrong" />
      </View>
      <View style={styles.copy}>
        <AppText style={styles.title} numberOfLines={2}>
          {item.title}
        </AppText>
        <AppText style={styles.meta}>{`${item.sourceLabel} · \u2066${item.number}\u2069`}</AppText>
        <View style={styles.tags}>
          <StatusBadge status={item.status} label={item.statusLabel} />
          {item.awaitingCustomer && <ActionRequiredTag />}
        </View>
        {item.appointment && (
          <View style={styles.line}>
            <Icon name="event_available" size={16} color="accentStrong" />
            <AppText style={styles.appointment}>{`موعد: ${item.appointment.dateLabel} - ${item.appointment.timeLabel}`}</AppText>
          </View>
        )}
        <AppText style={styles.meta}>{`آخر تحديث ${relativeTime(item.lastActivityAt)}`}</AppText>
      </View>
      <Icon name="chevron_left" size={20} color="textSecondary" direction="ltr" />
    </Pressable>
  );
});

export function RequestCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={44} height={44} radius={12} />
      <View style={styles.copy}>
        <SkeletonText lineHeight={23} width="65%" />
        <SkeletonText lineHeight={18} width="50%" />
        <Skeleton width={96} height={22} radius={radius.pill} />
      </View>
    </View>
  );
}

export function RequestsSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <SkeletonGroup label="جارٍ تحميل طلباتك" style={styles.list}>
      {Array.from({ length: cards }, (_, index) => (
        <RequestCardSkeleton key={index} />
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  list: { gap: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  cardAction: { borderColor: '#F8CDB4' },
  icon: { alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.sky },
  copy: { flex: 1, gap: 5 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },
  meta: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  appointment: { flex: 1, fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 20, color: colors.textPrimary },
});

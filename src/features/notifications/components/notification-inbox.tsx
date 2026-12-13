import { router, type Href } from 'expo-router';
import { memo } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import type { InboxNotification } from '@/api/notifications';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { useInbox } from '@/context/inbox-context';

import { destinationHref, openExternalDestination } from '../destinations';
import { iconOf, relativeTime } from '../format';
import { openMap } from '@/features/requests/components/message-extras';

const UNREAD_BG = '#FFF6F1';
const UNREAD_BORDER = '#F8CDB4';
const SECURITY_BG = '#F2F6FD';
const SECURITY_BORDER = '#CBD8F0';
const CARD_BORDER = '#E6EBF3';

type Props = {
  /** Called before navigating to a notification's destination (e.g. to close the panel). */
  onNavigate?: () => void;
  /** Guests: "log in" action. */
  onRequestLogin?: () => void;
  /** Notification to highlight (deep link). */
  focusId?: string | null;
};

const NotificationCard = memo(function NotificationCard({
  notification,
  busy,
  focused,
  onOpen,
  onMarkRead,
  onDelete,
}: {
  notification: InboxNotification;
  busy: boolean;
  focused: boolean;
  onOpen: (n: InboxNotification) => void;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const security = notification.category === 'security';
  const unread = !notification.read;
  return (
    <View
      style={[
        styles.card,
        unread && (security ? styles.cardSecurity : styles.cardUnread),
        focused && styles.cardFocused,
      ]}>
      <Pressable
        onPress={() => onOpen(notification)}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`${notification.title}. ${notification.body}. ${relativeTime(notification.createdAt)}${unread ? '. غير مقروء' : ''}`}
        style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}>
        <View style={[styles.cardIcon, security ? styles.cardIconSecurity : styles.cardIconAccount]}>
          <Icon name={iconOf(notification)} size={18} color={security ? 'primaryStrong' : 'accent'} />
        </View>
        <View style={styles.cardText}>
          <AppText style={styles.cardTitle}>{notification.title}</AppText>
          <AppText style={styles.cardBody}>{notification.body}</AppText>
          <AppText style={styles.cardTime}>{relativeTime(notification.createdAt)}</AppText>
        </View>
        {unread && <View style={styles.dot} accessibilityElementsHidden importantForAccessibility="no" />}
      </Pressable>
      <View style={styles.cardActions}>
        {!!notification.link && (
          <Pressable
            onPress={() => openMap(notification.link!.url)}
            hitSlop={6}
            accessibilityRole="link"
            accessibilityLabel={notification.link.label}
            style={({ pressed }) => [styles.smallAction, styles.linkAction, pressed && styles.pressed]}>
            <Icon name="map" size={16} color="accentStrong" />
            <AppText style={[styles.smallActionText, styles.linkText]}>{notification.link.label}</AppText>
          </Pressable>
        )}
        {unread && (
          <Pressable
            onPress={() => onMarkRead(notification.id)}
            disabled={busy}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`تحديد "${notification.title}" كمقروء`}
            style={({ pressed }) => [styles.smallAction, pressed && styles.pressed]}>
            <Icon name="done" size={16} color="textSecondary" />
            <AppText style={styles.smallActionText}>مقروء</AppText>
          </Pressable>
        )}
        <Pressable
          onPress={() => onDelete(notification.id)}
          disabled={busy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`حذف "${notification.title}"`}
          style={({ pressed }) => [styles.smallAction, pressed && styles.pressed]}>
          <Icon name="delete" size={16} color="danger" />
          <AppText style={[styles.smallActionText, styles.dangerText]}>حذف</AppText>
        </Pressable>
        {busy && <ActivityIndicator size="small" color={colors.accent} />}
      </View>
    </View>
  );
});

const SKELETON_CARDS = 4;

/** First load of the inbox: notification-card placeholders (icon, title, body, time, actions). */
function InboxSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الإشعارات" style={styles.list}>
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <View key={index} style={styles.card}>
          <View style={styles.cardMain}>
            <Skeleton width={34} height={34} radius={17} />
            <View style={styles.cardText}>
              <SkeletonText lineHeight={21} width="55%" />
              <SkeletonText lineHeight={20} lines={2} lastLineWidth="70%" />
              <SkeletonText lineHeight={17} width="25%" style={styles.skeletonTime} />
            </View>
          </View>
          <View style={styles.cardActions}>
            <Skeleton width={44} height={16} radius={radius.sm} style={styles.skeletonAction} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

/**
 * The notification inbox (newest first): "mark all read" / "delete all" (confirmed), one card per
 * notification (tap = mark read + open its destination; mark read; delete), paging on scroll, and
 * the loading / empty / error states of references 25-26. Every action goes through the backend.
 */
export function NotificationInbox({ onNavigate, onRequestLogin, focusId = null }: Props) {
  const inbox = useInbox();

  if (!inbox.available) {
    return (
      <View style={styles.center}>
        <View style={styles.emptyIcon}>
          <Icon name="notifications" size={26} color="textPrimary" />
        </View>
        <AppText style={styles.emptyTitle}>سجّل الدخول لعرض إشعاراتك</AppText>
        <AppText style={styles.emptyText}>إشعارات حسابك وتنبيهات الأمان هتظهر هنا بعد تسجيل الدخول.</AppText>
        {onRequestLogin && (
          <Pressable onPress={onRequestLogin} accessibilityRole="button" style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}>
            <AppText {...SINGLE_LINE_LABEL} style={styles.loginText}>
              تسجيل الدخول
            </AppText>
          </Pressable>
        )}
      </View>
    );
  }

  const open = async (notification: InboxNotification) => {
    if (!notification.read) await inbox.markRead(notification.id);
    // External link (admin announcement): open the browser, stay on the inbox.
    if (await openExternalDestination(notification.destination)) return;
    const href: Href = destinationHref(notification.destination);
    onNavigate?.();
    router.navigate(href);
  };

  const confirmDeleteAll = () =>
    Alert.alert('حذف كل الإشعارات؟', 'سيتم حذف كل الإشعارات من حسابك على التطبيق والموقع، ولا يمكن التراجع عن ذلك.', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'حذف الكل', style: 'destructive', onPress: () => void inbox.removeAll() },
    ]);

  const busyAll = inbox.pending.has('all:read') || inbox.pending.has('all:delete');
  const hasItems = inbox.items.length > 0;

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => void inbox.markAllRead()}
          disabled={!inbox.unreadCount || busyAll}
          accessibilityRole="button"
          accessibilityState={{ disabled: !inbox.unreadCount || busyAll }}
          hitSlop={6}>
          <AppText style={[styles.toolbarLink, (!inbox.unreadCount || busyAll) && styles.disabledText]}>تحديد الكل كمقروء</AppText>
        </Pressable>
        <Pressable onPress={confirmDeleteAll} disabled={!hasItems || busyAll} accessibilityRole="button" accessibilityState={{ disabled: !hasItems || busyAll }} hitSlop={6}>
          <AppText style={[styles.toolbarLink, styles.dangerText, (!hasItems || busyAll) && styles.disabledText]}>حذف الكل</AppText>
        </Pressable>
      </View>
      <View style={styles.separator} />

      {inbox.actionError && (
        <Pressable onPress={inbox.clearActionError} style={styles.alert} accessibilityRole="alert">
          <Icon name="error" size={16} color="danger" />
          <AppText style={styles.alertText}>{inbox.actionError}</AppText>
        </Pressable>
      )}

      {inbox.status === 'loading' && !hasItems ? (
        <InboxSkeleton />
      ) : inbox.status === 'error' && !hasItems ? (
        <View style={styles.center}>
          <AppText style={styles.emptyTitle}>تعذر تحميل الإشعارات</AppText>
          <Pressable onPress={() => void inbox.reload()} accessibilityRole="button" hitSlop={6}>
            <AppText style={styles.toolbarLink}>إعادة المحاولة</AppText>
          </Pressable>
        </View>
      ) : !hasItems ? (
        <View style={styles.center}>
          <View style={styles.emptyIcon}>
            <Icon name="notifications_off" size={26} color="textPrimary" />
          </View>
          <AppText style={styles.emptyTitle}>مفيش إشعارات جديدة</AppText>
          <AppText style={styles.emptyText}>أي تحديثات أو إشعارات جديدة هتظهر هنا.</AppText>
        </View>
      ) : (
        <FlatList
          data={inbox.items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <NotificationCard
              notification={item}
              busy={inbox.pending.has(item.id)}
              focused={item.id === focusId}
              onOpen={(n) => void open(n)}
              onMarkRead={(id) => void inbox.markRead(id)}
              onDelete={(id) => void inbox.remove(id)}
            />
          )}
          onEndReached={() => void inbox.loadMore()}
          onEndReachedThreshold={0.4}
          ListFooterComponent={inbox.loadingMore ? <ActivityIndicator style={styles.more} color={colors.accent} /> : undefined}
          initialScrollIndex={focusId ? Math.max(0, inbox.items.findIndex((n) => n.id === focusId)) : undefined}
          onScrollToIndexFailed={() => undefined}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.xs },
  toolbarLink: { fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 20, color: palette.orange400 },
  dangerText: { color: colors.danger },
  disabledText: { color: colors.placeholder },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: CARD_BORDER, marginHorizontal: spacing.md },
  list: { padding: spacing.md, gap: 10 },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: CARD_BORDER, backgroundColor: colors.background, overflow: 'hidden' },
  cardUnread: { backgroundColor: UNREAD_BG, borderColor: UNREAD_BORDER },
  cardSecurity: { backgroundColor: SECURITY_BG, borderColor: SECURITY_BORDER },
  cardFocused: { borderColor: palette.orange400, borderWidth: 2 },
  cardMain: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: 12, paddingHorizontal: 12 },
  cardIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cardIconAccount: { backgroundColor: '#FFE9DD' },
  cardIconSecurity: { backgroundColor: palette.blue100 },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  cardBody: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },
  cardTime: { fontFamily: fontFamily.arabic[400], fontSize: 11, lineHeight: 17, color: colors.placeholder, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.orange400, marginTop: 7 },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm, paddingHorizontal: 12, paddingBottom: 8, paddingTop: 2 },
  smallAction: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4, paddingHorizontal: 6, borderRadius: radius.sm },
  smallActionText: { fontFamily: fontFamily.arabic[600], fontSize: 11.5, lineHeight: 16, color: colors.textSecondary },
  linkAction: { flexShrink: 1, marginEnd: 'auto' },
  linkText: { flexShrink: 1, color: colors.accentStrong },
  pressed: { opacity: 0.6 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 6, margin: spacing.md, marginBottom: 0, padding: 10, borderRadius: radius.md, backgroundColor: '#FDECEA' },
  alertText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 19, color: colors.danger },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted, marginBottom: 6 },
  // Full width (not shrink-wrapped by the centered column): a measured-vs-drawn width gap on some
  // Android devices otherwise adds a line that overflows onto the button below.
  emptyTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 24, color: colors.textPrimary, textAlign: 'center' },
  emptyText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },
  loginButton: { marginTop: spacing.sm, height: 44, paddingHorizontal: spacing.xl, borderRadius: radius.md, backgroundColor: palette.orange400, alignItems: 'center', justifyContent: 'center' },
  loginText: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  more: { marginVertical: spacing.md },
  skeletonTime: { marginTop: 2 },
  skeletonAction: { marginVertical: 4 },
});

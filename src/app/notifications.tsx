import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiClientError } from '@/api';
import { notificationsApi } from '@/api/notifications';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, radius, spacing } from '@/design-system';
import { useInbox } from '@/context/inbox-context';
import { NotificationInbox } from '@/features/notifications/components/notification-inbox';
import { PushSettingsBar } from '@/features/notifications/components/push-settings-bar';
import { destinationHref, isNotificationId, openExternalDestination } from '@/features/notifications/destinations';

/**
 * Notification inbox screen (signed in only), also the entry point of push deep links:
 *  - ?open=<id>: the tapped notification is loaded, marked read and its destination opened in place
 *    of this screen. A deleted / foreign / unknown notification shows an explanation instead.
 *  - ?focus=<id>: highlights one notification of the list.
 */
export default function NotificationsScreen() {
  const params = useLocalSearchParams<{ open?: string; focus?: string }>();
  const insets = useSafeAreaInsets();
  const inbox = useInbox();
  const openId = isNotificationId(params.open) ? params.open : null;
  const [resolving, setResolving] = useState(Boolean(openId));
  const [error, setError] = useState<string | null>(params.open && !openId ? 'رابط الإشعار غير صالح.' : null);
  const handled = useRef<string | null>(null);
  const { markRead } = inbox;

  useEffect(() => {
    if (!openId || handled.current === openId) return;
    handled.current = openId;
    notificationsApi.get(openId).then(
      async ({ notification }) => {
        if (!notification.read) await markRead(notification.id);
        // External link (admin announcement): open the browser and show the notification in the inbox.
        if (await openExternalDestination(notification.destination)) {
          router.replace({ pathname: '/notifications', params: { focus: notification.id } });
          return;
        }
        router.replace(destinationHref(notification.destination));
      },
      (failure: unknown) => {
        setError(isApiClientError(failure) && failure.status === 404 ? 'هذا الإشعار غير متاح: ربما تم حذفه أو أنه يخص حساباً آخر.' : 'تعذر فتح الإشعار حالياً، حاول مرة أخرى.');
        setResolving(false);
      },
    );
  }, [openId, markRead]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={8} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
        <View style={styles.headerText}>
          <AppText style={styles.title} accessibilityRole="header">
            الإشعارات
          </AppText>
          <AppText style={styles.subtitle}>تابع آخر التحديثات والطلبات الخاصة بي</AppText>
        </View>
      </View>
      {error && (
        <View style={styles.alert} accessibilityRole="alert">
          <Icon name="info" size={16} color="danger" />
          <AppText style={styles.alertText}>{error}</AppText>
        </View>
      )}
      {resolving ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
          <AppText style={styles.subtitle}>جارٍ فتح الإشعار...</AppText>
        </View>
      ) : (
        <View style={styles.body}>
          <NotificationInbox focusId={isNotificationId(params.focus) ? params.focus : null} />
        </View>
      )}
      <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.surfaceMuted }}>
        <PushSettingsBar />
      </View>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  pressed: { opacity: 0.6 },
  headerText: { flex: 1 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30, color: colors.textPrimary },
  subtitle: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: spacing.md, padding: 10, borderRadius: radius.md, backgroundColor: '#FDECEA' },
  alertText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 19, color: colors.danger },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  body: { flex: 1 },
});

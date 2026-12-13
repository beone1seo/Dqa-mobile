import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { InboxNotification } from '@/api/notifications';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { useInbox } from '@/context/inbox-context';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';

import { destinationHref, openExternalDestination } from '../destinations';
import { iconOf } from '../format';

const TOAST_MS = 5000;

/**
 * A notification that arrives while the app is open, shown over any screen for 5 seconds. Opening
 * it marks it read and goes to its exact request or page; it stays in the inbox either way.
 */
export function NotificationToast() {
  const { arrived } = useInbox();
  return arrived ? <Toast key={arrived.id} notification={arrived} /> : null;
}

function Toast({ notification }: { notification: InboxNotification }) {
  const insets = useSafeAreaInsets();
  const { dismissArrived, markRead } = useInbox();

  useEffect(() => {
    const timer = setTimeout(dismissArrived, TOAST_MS);
    return () => clearTimeout(timer);
  }, [dismissArrived]);

  const open = async () => {
    dismissArrived();
    void markRead(notification.id);
    if (await openExternalDestination(notification.destination)) return;
    router.navigate(destinationHref(notification.destination));
  };

  return (
    <Animated.View entering={FadeInUp.duration(280)} exiting={FadeOutUp.duration(220)} pointerEvents="box-none" style={[styles.wrap, { top: insets.top + spacing.xs }]}>
      <DirectionView direction="rtl" style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Pressable
          onPress={() => void open()}
          accessibilityRole="button"
          accessibilityLabel={`${notification.title}. ${notification.body}`}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
          <View style={styles.icon}>
            <Icon name={iconOf(notification)} size={20} color="accentStrong" />
          </View>
          <View style={styles.copy}>
            <AppText style={styles.title} numberOfLines={2}>
              {notification.title}
            </AppText>
            <AppText style={styles.body} numberOfLines={2}>
              {notification.body}
            </AppText>
          </View>
        </Pressable>
        <Pressable onPress={dismissArrived} hitSlop={8} accessibilityRole="button" accessibilityLabel="إخفاء الإشعار" style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <Icon name="close" size={18} color="textSecondary" />
        </Pressable>
      </DirectionView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center', zIndex: 60 },
  toast: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.orange400,
    backgroundColor: colors.background,
    boxShadow: '0 10px 28px rgba(8, 26, 51, 0.22)',
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE9DD' },
  copy: { flex: 1, gap: 1 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  body: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});

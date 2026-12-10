import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, radius, spacing } from '@/design-system';

import { usePushNotifications } from '@/context/push-notifications-context';

/** Lets the screen behind settle (navigation from login / guest entry) before the sheet slides in. */
const SHOW_DELAY_MS = 700;

/**
 * In-app explanation shown once, before the system permission dialog. "Enable" opens the OS
 * dialog; "Not now" closes it for good (the app keeps working without notifications).
 */
export function NotificationIntroSheet({ allowed }: { allowed: boolean }) {
  const { shouldPrompt, busy, enable, dismiss } = usePushNotifications();
  const insets = useSafeAreaInsets();
  const wanted = allowed && shouldPrompt;
  // Becomes true once the delay has passed; the sheet is shown only while it is still wanted.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [wanted]);

  return (
    <Modal visible={visible && wanted} transparent animationType="slide" statusBarTranslucent onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="إغلاق" onPress={busy ? undefined : dismiss} />
        <DirectionView direction="rtl" style={[styles.sheet, { paddingBottom: spacing.xl + insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <View style={styles.iconWrap}>
            <Icon name="notifications" size={30} color="accent" />
          </View>
          <AppText variant="tagline" align="center">
            فعّل الإشعارات
          </AppText>
          <AppText variant="body" color="textSecondary" align="center" style={styles.text}>
            نرسل لك تنبيهات مهمة عن حسابك وخدمات دقة في الوقت المناسب. يمكنك تغيير ذلك لاحقاً من إعدادات الجهاز.
          </AppText>
          <View style={styles.actions}>
            <Button label="تفعيل الإشعارات" variant="strong" loading={busy} onPress={() => void enable()} />
            <Button label="ليس الآن" variant="secondary" disabled={busy} onPress={dismiss} />
          </View>
        </DirectionView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8, 26, 51, 0.45)',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg + 8,
    borderTopRightRadius: radius.lg + 8,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.backgroundInverse,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  // Fixed layout width (not shrink-wrapped by the centered sheet), so the Arabic paragraph never
  // gains a clipped extra line on Android.
  text: { width: '100%', maxWidth: 320 },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
});

import { Pressable, StyleSheet, View, ActivityIndicator } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { usePushNotifications } from '@/context/push-notifications-context';

/**
 * Fixed bottom area of the notification panel / screen: the current push state and the two
 * working controls "تفعيل الإشعارات" / "غلق الإشعارات". The OS permission is only requested from
 * "تفعيل"; a denial is explained with a shortcut to the system settings. Turning push off never
 * affects the in-app inbox.
 */
export function PushSettingsBar() {
  const push = usePushNotifications();
  const denied = push.permission === 'denied';

  let status: string;
  if (push.unavailable) status = 'الإشعارات الخارجية غير متاحة في هذه النسخة من التطبيق. الإشعارات هتفضل تظهر هنا.';
  else if (push.enabled) status = 'الإشعارات مفعّلة على هذا الجهاز.';
  else if (denied) status = 'إذن الإشعارات مرفوض من إعدادات الجهاز.';
  else if (push.accountOff) status = 'الإشعارات متوقفة لحسابك (على التطبيق والموقع).';
  else status = 'الإشعارات متوقفة على هذا الجهاز.';

  return (
    <View style={styles.bar}>
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, push.enabled && styles.statusDotOn]} />
        <AppText style={styles.status} accessibilityLiveRegion="polite">
          {status}
        </AppText>
        {push.busy && <ActivityIndicator size="small" color={colors.accent} />}
      </View>
      <View style={styles.buttons}>
        <Pressable
          onPress={() => void push.enable()}
          disabled={push.busy || push.enabled}
          accessibilityRole="button"
          accessibilityState={{ disabled: push.busy || push.enabled, selected: push.enabled }}
          style={({ pressed }) => [styles.button, styles.enable, push.enabled && styles.activeEnable, (push.busy || push.enabled) && styles.dim, pressed && styles.pressed]}>
          <Icon name="notifications_active" size={18} color="textPrimary" />
          <AppText style={styles.buttonText}>تفعيل الإشعارات</AppText>
        </Pressable>
        <Pressable
          onPress={() => void push.disable()}
          disabled={push.busy || (!push.enabled && !push.accountOff && push.permission !== 'granted')}
          accessibilityRole="button"
          accessibilityState={{ disabled: push.busy, selected: !push.enabled }}
          style={({ pressed }) => [styles.button, styles.disable, !push.enabled && styles.activeDisable, push.busy && styles.dim, pressed && styles.pressed]}>
          <Icon name="notifications_off" size={18} color="danger" />
          <AppText style={[styles.buttonText, styles.disableText]}>غلق الإشعارات</AppText>
        </Pressable>
      </View>
      {denied && !push.unavailable && (
        <Pressable onPress={push.openSystemSettings} accessibilityRole="button" style={styles.settingsLink} hitSlop={6}>
          <Icon name="settings" size={16} color="link" />
          <AppText style={styles.settingsText}>فتح إعدادات الجهاز للسماح بالإشعارات</AppText>
        </Pressable>
      )}
      {push.notice && (
        <AppText style={[styles.notice, push.notice.tone === 'error' && styles.noticeError]} accessibilityRole={push.notice.tone === 'error' ? 'alert' : undefined}>
          {push.notice.text}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: 8, borderTopWidth: 1, borderTopColor: '#E6EBF3', backgroundColor: colors.surfaceMuted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.placeholder },
  statusDotOn: { backgroundColor: '#1F9D5C' },
  status: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, height: 44, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1 },
  enable: { backgroundColor: colors.background, borderColor: palette.orange400 },
  activeEnable: { backgroundColor: palette.orange400 },
  disable: { backgroundColor: colors.background, borderColor: '#F3B8B2' },
  activeDisable: { backgroundColor: '#FDECEA' },
  buttonText: { fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 20, color: colors.textPrimary },
  disableText: { color: colors.danger },
  dim: { opacity: 0.75 },
  pressed: { opacity: 0.6 },
  settingsLink: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  settingsText: { fontFamily: fontFamily.arabic[600], fontSize: 12, lineHeight: 18, color: colors.link },
  notice: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: '#1F7A4D' },
  noticeError: { color: colors.danger },
});

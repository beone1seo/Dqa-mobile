import { Pressable, StyleSheet, View } from 'react-native';

import { SideDrawer } from '@/components/overlay/side-drawer';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, spacing } from '@/design-system';

import { NotificationInbox } from './notification-inbox';
import { PushSettingsBar } from './push-settings-bar';

/**
 * Notification panel (references 25-26): grows out of the right screen edge (the bell's side),
 * opposite to the side menu, and opens independently of it. The inbox scrolls; the push settings
 * stay fixed at the bottom.
 */
export function NotificationPanel({ visible, onClose, onRequestLogin }: { visible: boolean; onClose: () => void; onRequestLogin: () => void }) {
  return (
    <SideDrawer visible={visible} side="right" onClose={onClose} accessibilityLabel="الإشعارات">
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText style={styles.title} accessibilityRole="header">
            الإشعارات
          </AppText>
          <AppText style={styles.subtitle}>تابع آخر التحديثات والطلبات الخاصة بي</AppText>
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="إغلاق الإشعارات" hitSlop={8} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <Icon name="close" size={18} color="textPrimary" />
        </Pressable>
      </View>
      <View style={styles.body}>
        <NotificationInbox
          onNavigate={onClose}
          onRequestLogin={() => {
            onClose();
            onRequestLogin();
          }}
        />
      </View>
      <PushSettingsBar />
    </SideDrawer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  headerText: { flex: 1 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30, color: colors.textPrimary },
  subtitle: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  pressed: { opacity: 0.7 },
  body: { flex: 1 },
});

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, radius, spacing } from '@/design-system';
import { DOCS } from '@/features/documents/components/document-parts';

/**
 * "هل أنت متأكد من تسجيل الخروج؟" (design dqa_mobile_app.html). Confirming ends the session with
 * the existing logout; the root navigator then shows the login screen.
 */
export function LogoutDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { logout } = useAuth();
  const [leaving, setLeaving] = useState(false);

  const confirm = async () => {
    setLeaving(true);
    onClose();
    await logout();
    setLeaving(false);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="إغلاق" />
        <DirectionView direction="rtl" style={styles.card}>
          <View style={styles.icon}>
            <Icon name="logout" size={28} color="accentStrong" />
          </View>
          <AppText style={styles.title} accessibilityRole="header">
            هل أنت متأكد من تسجيل الخروج؟
          </AppText>
          <AppText style={styles.text}>يمكنك تسجيل الدخول مرة أخرى في أي وقت للوصول إلى مستنداتك وطلباتك.</AppText>
          <View style={styles.actions}>
            <Button variant="strong" label="تأكيد تسجيل الخروج" loading={leaving} onPress={() => void confirm()} />
            <Button variant="secondary" label="إلغاء" disabled={leaving} onPress={onClose} />
          </View>
        </DirectionView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(8, 26, 51, 0.6)' },
  card: { width: '100%', maxWidth: 420, gap: spacing.xs, padding: spacing.xl, borderRadius: 24, backgroundColor: colors.background },
  icon: { alignSelf: 'center', width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.peach, marginBottom: spacing.xs },
  title: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 18, lineHeight: 28, color: colors.textPrimary },
  text: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary },
  actions: { gap: spacing.xs, marginTop: spacing.sm },
});

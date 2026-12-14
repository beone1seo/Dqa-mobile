import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiClientError } from '@/api';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, pageGutter, radius, spacing } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { goBack, ServicesHeader } from '@/features/services/components/services-header';

const RED = '#DC2626';
const RED_TINT = '#FEF2F2';
const RED_BORDER = '#FECACA';

/**
 * "تأكيد حذف الحساب" (design: image 33): back button, title and logo mark on top; a centred card with
 * the red warning, the question, what deletion means, "تأكيد حذف الحساب" and "إلغاء".
 * Confirming calls POST /api/auth/delete-account (the same endpoint as the website). On success the
 * session and cached data are cleared and the root navigator shows the auth screens (Login); a
 * refusal keeps this screen with the reason.
 */
export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const { deleteAccount } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
    } catch (failure) {
      setError(isApiClientError(failure) && failure.kind === 'http' ? failure.message : 'تعذر حذف الحساب، تحقق من اتصالك وحاول مرة أخرى');
      setDeleting(false);
    }
  };

  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <ServicesHeader title="تأكيد حذف الحساب" />
      <ScrollView style={styles.body} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.icon}>
            <Icon name="report" size={26} color="danger" />
          </View>
          <AppText style={styles.title} accessibilityRole="header">
            هل أنت متأكد من رغبتك في حذف حسابك؟
          </AppText>
          <AppText style={styles.text}>
            حذف الحساب إجراء نهائي ولا يمكن التراجع عنه، وسيتم مسح بياناتك ومستنداتك ورسائلك المسجلة لدى دقة. الطلبات التي صدر لها عرض سعر يحتفظ بها
            المكتب كسجل عمل دون بياناتك الشخصية.
          </AppText>
          <FormAlert message={error} />
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="تأكيد حذف الحساب"
              accessibilityState={{ disabled: deleting, busy: deleting }}
              disabled={deleting}
              onPress={() => void confirm()}
              style={({ pressed }) => [styles.button, styles.danger, pressed && styles.pressed]}>
              {deleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <AppText {...SINGLE_LINE_LABEL} style={[styles.label, styles.dangerLabel]}>
                  تأكيد حذف الحساب
                </AppText>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إلغاء"
              accessibilityState={{ disabled: deleting }}
              disabled={deleting}
              onPress={goBack}
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed, deleting && styles.disabled]}>
              <AppText {...SINGLE_LINE_LABEL} style={styles.label}>
                إلغاء
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, backgroundColor: colors.surfaceMuted },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: pageGutter, paddingTop: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E6EAF0',
    backgroundColor: colors.background,
    shadowColor: '#0A1F3C',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  icon: { alignSelf: 'center', width: 60, height: 60, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: RED_TINT, borderWidth: 1, borderColor: RED_BORDER },
  title: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 31, color: colors.textPrimary },
  text: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  button: { height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  danger: { backgroundColor: RED },
  cancel: { backgroundColor: colors.surfaceMuted },
  label: { fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: colors.textPrimary, textAlign: 'center' },
  dangerLabel: { color: '#FFFFFF' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.6 },
});

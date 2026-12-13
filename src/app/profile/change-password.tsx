import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { authApi } from '@/api/auth';
import { FormPasswordInput } from '@/components/form/form-inputs';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, spacing } from '@/design-system';
import { FormAlert, InlineLink } from '@/features/auth/components/auth-bits';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { PasswordStrengthMeter } from '@/features/auth/components/password-strength-meter';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { changePasswordSchema, type ChangePasswordValues } from '@/features/profile/profile-fields';

const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

/**
 * Change password (design dqa_change_password.html): POST /api/auth/change-password checks the
 * current password, keeps this session and signs out the other devices. "هل نسيت كلمة المرور؟"
 * opens the Login screen's own recovery flow for the signed-in account.
 */
export default function ChangePasswordScreen() {
  const [done, setDone] = useState(false);
  const { field, values, submit, submitting, formError } = useAuthForm<ChangePasswordValues>({
    schema: changePasswordSchema,
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
    apiFields: ['currentPassword', 'newPassword', 'confirmNewPassword'],
    dependents: { currentPassword: ['newPassword'], newPassword: ['confirmNewPassword'] },
    onValid: async ({ currentPassword, newPassword, confirmNewPassword }) => {
      await authApi.changePassword(currentPassword, newPassword, confirmNewPassword);
      setDone(true);
    },
  });
  const finish = () => {
    setDone(false);
    back();
  };

  return (
    <>
      <AuthScreenLayout hero="changePassword" heroCaption="أمان الحساب" title="إنشاء كلمة مرور جديدة" subtitle="اختر كلمة مرور قوية لحماية حسابك وضمان أمان بياناتك.">
        <View>
          <FormPasswordInput label="كلمة المرور الحالية" placeholder="••••••••" autoComplete="current-password" {...field('currentPassword')} />
          <View style={styles.forgot}>
            <InlineLink label="هل نسيت كلمة المرور؟" onPress={() => router.push('/profile/forgot-password')} disabled={submitting} />
          </View>
        </View>
        <FormPasswordInput label="كلمة المرور الجديدة" icon="key" placeholder="••••••••" autoComplete="new-password" {...field('newPassword')}>
          <PasswordStrengthMeter password={values.newPassword ?? ''} />
        </FormPasswordInput>
        <FormPasswordInput label="تأكيد كلمة المرور الجديدة" icon="verified_user" placeholder="••••••••" autoComplete="new-password" {...field('confirmNewPassword')} />
        <FormAlert message={formError} />
        <Button variant="strong" label="حفظ كلمة المرور الجديدة" loading={submitting} onPress={submit} />
        <Button variant="secondary" label="إلغاء" disabled={submitting} onPress={back} />
      </AuthScreenLayout>

      <Modal visible={done} transparent animationType="fade" onRequestClose={finish} statusBarTranslucent>
        <View style={styles.backdrop}>
          <DirectionView direction="rtl" style={styles.dialog}>
            <View style={styles.icon}>
              <Icon name="verified" size={32} color="fieldIcon" />
            </View>
            <AppText style={styles.title} accessibilityRole="header">
              تم تغيير كلمة المرور بنجاح
            </AppText>
            <AppText style={styles.text}>يمكنك الآن المتابعة باستخدام كلمة المرور الجديدة.</AppText>
            <Button variant="strong" label="متابعة" onPress={finish} />
          </DirectionView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(8, 26, 51, 0.6)' },
  dialog: { width: '100%', maxWidth: 420, gap: spacing.sm, padding: spacing.xl, borderRadius: 24, backgroundColor: colors.background },
  icon: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.navy700 },
  title: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 18, lineHeight: 28, color: colors.textPrimary },
  text: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary },
});

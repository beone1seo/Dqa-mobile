import { Redirect, router } from 'expo-router';

import { FormPasswordInput } from '@/components/form/form-inputs';
import { Button } from '@/components/ui/button';
import { FormAlert, InlineLink } from '@/features/auth/components/auth-bits';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { PasswordStrengthMeter } from '@/features/auth/components/password-strength-meter';
import { useResetPasswordForm } from '@/features/auth/hooks/use-reset-password-form';

/** New password (after a verified recovery code). Unreachable without a recovery authorization. */
export default function ResetPasswordScreen() {
  const { recovery, field, submit, submitting, formError, newPassword, expired, requestNewCode } = useResetPasswordForm();

  if (recovery?.completed) return <Redirect href="/reset-success" />;
  if (!recovery?.resetToken && !expired) return <Redirect href="/forgot-password" />;

  return (
    <AuthScreenLayout
      hero="security"
      heroCaption="استعادة الحساب"
      title="إنشاء كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية لحماية حسابك."
      footer={<InlineLink label="العودة إلى تسجيل الدخول" onPress={() => router.replace('/login')} />}>
      <FormPasswordInput label="كلمة المرور الجديدة" icon="key" placeholder="••••••••" autoComplete="new-password" {...field('newPassword')} disabled={submitting || expired}>
        {newPassword.length > 0 && <PasswordStrengthMeter password={newPassword} />}
      </FormPasswordInput>
      <FormPasswordInput
        label="تأكيد كلمة المرور الجديدة"
        icon="verified_user"
        placeholder="••••••••"
        autoComplete="new-password"
        {...field('confirmNewPassword')}
        disabled={submitting || expired}
      />
      <FormAlert message={formError} />
      {expired ? (
        <Button variant="strong" label="طلب رمز جديد" onPress={requestNewCode} />
      ) : (
        <Button variant="strong" label="تغيير كلمة المرور" loading={submitting} onPress={submit} />
      )}
    </AuthScreenLayout>
  );
}

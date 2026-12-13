import { Redirect, router } from 'expo-router';

import { FormPasswordInput, FormTextField } from '@/components/form/form-inputs';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth-context';

import { useForgotPasswordForm } from '../hooks/use-forgot-password-form';
import { useResetPasswordForm } from '../hooks/use-reset-password-form';
import { BACK_TO_CHANGE_PASSWORD, backToChangePassword, RECOVERY_ROUTES, type RecoveryFlow } from '../recovery-flow';
import { FormAlert, InlineLink } from './auth-bits';
import { AuthScreenLayout } from './auth-screen-layout';
import { OtpVerificationView } from './otp-verification-view';
import { PasswordStrengthMeter } from './password-strength-meter';

/**
 * Password recovery screens, shared by Login and by "تغيير كلمة المرور" of a signed-in user (see
 * recovery-flow.ts). One flow: email code -> verification -> new password -> sign in again.
 */

/** Forgot password (design screen 8): request a recovery code by email. */
export function ForgotPasswordView({ flow }: { flow: RecoveryFlow }) {
  const { field, submit, submitting, formError, accountEmail } = useForgotPasswordForm(flow);

  return (
    <AuthScreenLayout
      hero="security"
      heroCaption="استعادة الحساب"
      title="نسيت كلمة المرور؟"
      subtitle="استعد حسابك عن طريق البريد الإلكتروني"
      footer={
        flow === 'account' ? (
          <InlineLink label={BACK_TO_CHANGE_PASSWORD} onPress={backToChangePassword} />
        ) : (
          <InlineLink label="العودة إلى تسجيل الدخول" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />
        )
      }>
      <FormTextField
        label="البريد الإلكتروني"
        icon="mail"
        placeholder="أدخل بريدك الإلكتروني"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        valueDirection="ltr"
        returnKeyType="send"
        onSubmitEditing={submit}
        {...field('email')}
        // Signed in: the code goes to the account's own address.
        disabled={submitting || !!accountEmail}
      />
      <FormAlert message={formError} />
      <Button variant="strong" label="إرسال رمز التحقق" loading={submitting} onPress={submit} />
    </AuthScreenLayout>
  );
}

/**
 * Password-recovery code verification. Separate from registration verification: it calls the
 * recovery endpoints, and only a verified recovery code unlocks the New Password screen.
 */
export function VerifyResetOtpView({ flow }: { flow: RecoveryFlow }) {
  const { recovery, verifyRecoveryOtp, resendRecovery } = useAuth();
  const routes = RECOVERY_ROUTES[flow];
  if (!recovery) return <Redirect href={routes.forgot} />;

  return (
    <OtpVerificationView
      heroCaption="استعادة الحساب"
      subtitle="إذا كان البريد مسجلاً لدينا، فقد أرسلنا إليه رمز استعادة كلمة المرور"
      maskedEmail={recovery.maskedEmail}
      timers={recovery.timers}
      onVerify={async (otp) => {
        await verifyRecoveryOtp(otp);
        router.replace(routes.reset);
      }}
      onResend={resendRecovery}
      footer={
        flow === 'account' ? (
          <InlineLink label={BACK_TO_CHANGE_PASSWORD} onPress={backToChangePassword} />
        ) : (
          <InlineLink icon="arrow_forward" label="تعديل البريد الإلكتروني" onPress={() => router.replace(routes.forgot)} />
        )
      }
    />
  );
}

/** New password (after a verified recovery code). Unreachable without a recovery authorization. */
export function ResetPasswordView({ flow }: { flow: RecoveryFlow }) {
  const { recovery, field, submit, submitting, formError, newPassword, expired, requestNewCode } = useResetPasswordForm(flow);

  // Signed in, finishing ends the session (the server revoked it): the root navigator replaces this
  // screen by Login, which opens the success screen.
  if (recovery?.completed) return flow === 'account' ? null : <Redirect href="/reset-success" />;
  if (!recovery?.resetToken && !expired) return <Redirect href={RECOVERY_ROUTES[flow].forgot} />;

  return (
    <AuthScreenLayout
      hero="security"
      heroCaption="استعادة الحساب"
      title="إنشاء كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية لحماية حسابك."
      footer={
        flow === 'account' ? (
          <InlineLink label={BACK_TO_CHANGE_PASSWORD} onPress={backToChangePassword} />
        ) : (
          <InlineLink label="العودة إلى تسجيل الدخول" onPress={() => router.replace('/login')} />
        )
      }>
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

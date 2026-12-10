import { router } from 'expo-router';

import { FormTextField } from '@/components/form/form-inputs';
import { Button } from '@/components/ui/button';
import { FormAlert, InlineLink } from '@/features/auth/components/auth-bits';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { useForgotPasswordForm } from '@/features/auth/hooks/use-forgot-password-form';

/** Forgot password (design screen 8): request a recovery code by email. */
export default function ForgotPasswordScreen() {
  const { field, submit, submitting, formError } = useForgotPasswordForm();

  return (
    <AuthScreenLayout
      hero="security"
      heroCaption="استعادة الحساب"
      title="نسيت كلمة المرور؟"
      subtitle="استعد حسابك عن طريق البريد الإلكتروني"
      footer={<InlineLink label="العودة إلى تسجيل الدخول" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />}>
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
      />
      <FormAlert message={formError} />
      <Button variant="strong" label="إرسال رمز التحقق" loading={submitting} onPress={submit} />
    </AuthScreenLayout>
  );
}

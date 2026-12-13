import { Redirect, router } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormTextField, FormPasswordInput } from '@/components/form/form-inputs';
import { Button } from '@/components/ui/button';
import type { TextInputHandle } from '@/components/ui/text-field';
import { useAuth } from '@/context/auth-context';
import { FooterPrompt, FormAlert, InlineLink, OrDivider } from '@/features/auth/components/auth-bits';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { useLoginForm } from '@/features/auth/hooks/use-login-form';

/** Login (design screen 6): email or Egyptian mobile number + password, guest access. */
export default function LoginScreen() {
  const { field, submit, submitting, formError, continueAsGuest } = useLoginForm();
  const passwordRef = useRef<TextInputHandle>(null);
  const { recovery } = useAuth();

  // A signed-in user reset the forgotten password: the session ended here, show the confirmation.
  if (recovery?.completed) return <Redirect href="/reset-success" />;

  return (
    <AuthScreenLayout
      hero="login"
      heroCaption="دقة للحلول المالية والمراجعة"
      title="مرحباً بعودتك"
      subtitle="كل أعمالك وخدماتك المالية في مكان واحد."
      footer={<FooterPrompt prompt="ليس لديك حساب؟" action="إنشاء حساب جديد" onPress={() => router.push('/register')} />}>
      <FormTextField
        label="رقم الهاتف أو البريد الإلكتروني"
        icon="person"
        placeholder="name@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        valueDirection="ltr"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        {...field('identifier')}
      />
      <View>
        <FormPasswordInput
          ref={passwordRef}
          label="كلمة المرور"
          placeholder="••••••••"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={submit}
          {...field('password')}
        />
        <View style={styles.forgot}>
          <InlineLink label="هل نسيت كلمة المرور؟" onPress={() => router.push('/forgot-password')} disabled={submitting} />
        </View>
      </View>

      <FormAlert message={formError} />
      <Button variant="strong" label="تسجيل الدخول" loading={submitting} onPress={submit} />

      <View style={styles.alternatives}>
        <OrDivider />
        <Button variant="secondary" icon="explore" label="الدخول كزائر" onPress={continueAsGuest} disabled={submitting} />
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  forgot: {
    alignSelf: 'flex-end',
    marginTop: 15,
  },
  alternatives: {
    marginTop: 20,
    gap: 12,
  },
});

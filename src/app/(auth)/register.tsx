import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FormCheckbox, FormTextField, FormPhoneInput, FormPasswordInput } from '@/components/form/form-inputs';
import { Button } from '@/components/ui/button';
import { ChoiceChips, FooterPrompt, FormAlert } from '@/features/auth/components/auth-bits';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { PasswordStrengthMeter } from '@/features/auth/components/password-strength-meter';
import { useRegisterForm } from '@/features/auth/hooks/use-register-form';
import { ANNUAL_TRANSACTION_VOLUME_QUESTION, ANNUAL_TRANSACTION_VOLUMES } from '@/features/auth/validation';
import { LegalTextLink, useLegalLabels } from '@/features/legal/components/legal-links';

/** Registration (design screen 7). On success the user continues to email verification. */
export default function RegisterScreen() {
  const { field, submit, submitting, formError, password, volume, setVolume } = useRegisterForm();
  const legalLabels = useLegalLabels();

  return (
    <AuthScreenLayout
      hero="register"
      legalPresentation="modal"
      heroCaption="دقة للحلول المالية والمراجعة"
      title="انضم إلى DQA"
      subtitle="أنشئ حسابك وابدأ رحلتك نحو إدارة مالية أكثر دقة واحترافية."
      footer={<FooterPrompt prompt="لديك حساب بالفعل؟" action="تسجيل الدخول" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />}>
      <View style={styles.nameRow}>
        <View style={styles.nameCell}>
          <FormTextField label="الاسم الأول" placeholder="محمد" autoComplete="given-name" textContentType="givenName" {...field('firstName')} />
        </View>
        <View style={styles.nameCell}>
          <FormTextField label="الاسم الثاني" placeholder="أحمد" autoComplete="additional-name" textContentType="middleName" {...field('secondName')} />
        </View>
        <View style={styles.nameCell}>
          <FormTextField label="الاسم الثالث" placeholder="العبدالله" autoComplete="family-name" textContentType="familyName" {...field('thirdName')} />
        </View>
      </View>

      <FormPhoneInput label="رقم الهاتف" placeholder="01X XXXX XXXX" {...field('phone')} />
      <FormTextField
        label="البريد الإلكتروني"
        icon="mail"
        placeholder="name@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        valueDirection="ltr"
        {...field('email')}
      />

      <ChoiceChips label={ANNUAL_TRANSACTION_VOLUME_QUESTION} options={ANNUAL_TRANSACTION_VOLUMES} value={volume} onChange={setVolume} disabled={submitting} />

      <FormPasswordInput label="كلمة المرور" icon="lock" placeholder="••••••••" autoComplete="new-password" {...field('password')}>
        {password.length > 0 && <PasswordStrengthMeter password={password} />}
      </FormPasswordInput>
      <FormPasswordInput label="تأكيد كلمة المرور" icon="verified_user" placeholder="••••••••" autoComplete="new-password" {...field('confirmPassword')} />

      {/* Required, unchecked by default. The documents open in a native modal over this screen, so nothing typed is lost.
          Labels: the documents' published titles (Dashboard). */}
      <FormCheckbox accessibilityLabel={`أوافق على ${legalLabels.terms} و${legalLabels.privacy}`} {...field('legalConsent')}>
        أوافق على <LegalTextLink id="terms" label={legalLabels.terms} presentation="modal" />
        {' و'}
        <LegalTextLink id="privacy" label={legalLabels.privacy} presentation="modal" />
      </FormCheckbox>

      <FormAlert message={formError} />
      <Button variant="strong" label="إنشاء حساب" loading={submitting} onPress={submit} />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  nameRow: {
    flexDirection: 'row',
    gap: 8,
  },
  nameCell: {
    flex: 1,
  },
});

import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { User } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { FormPhoneInput, FormTextField } from '@/components/form/form-inputs';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, spacing } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { normalizeName } from '@/features/auth/validation';
import { localPhone, personalDataSchema, type PersonalDataValues } from '@/features/profile/profile-fields';
import { announceProfileSaved } from '@/features/profile/use-profile';

const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

/**
 * "تعديل البيانات الشخصية" (edit modal of dqa_profile_mobile_app.html), a transparent modal route
 * over the profile so the form stays above the keyboard.
 */
export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  return (
    <DirectionView direction="rtl" style={styles.backdrop}>
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}
        showsVerticalScrollIndicator={false}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="إغلاق" />
        <View style={styles.card}>
          <AppText style={styles.title} accessibilityRole="header">
            تعديل البيانات الشخصية
          </AppText>
          {user ? <EditForm user={user} /> : <FormAlert message="تعذر تحميل بياناتك، أغلق النافذة وحاول مرة أخرى." />}
        </View>
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

function EditForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const { field, submit, submitting, formError } = useAuthForm<PersonalDataValues>({
    schema: personalDataSchema,
    defaultValues: { firstName: user.firstName, secondName: user.secondName, thirdName: user.thirdName, phone: localPhone(user.phone) },
    apiFields: ['firstName', 'secondName', 'thirdName', 'phone'],
    onValid: async (values) => {
      const saved = await profileApi.update({
        firstName: normalizeName(values.firstName),
        secondName: normalizeName(values.secondName),
        thirdName: normalizeName(values.thirdName),
        phone: values.phone.trim(),
      });
      updateUser(saved.user);
      announceProfileSaved('تم حفظ التعديلات بنجاح');
      close();
    },
  });

  return (
    <>
      <FormTextField label="الاسم الأول" icon="person" autoComplete="given-name" {...field('firstName')} />
      <FormTextField label="الاسم الثاني" icon="person" autoComplete="additional-name" {...field('secondName')} />
      <FormTextField label="الاسم الثالث" icon="person" autoComplete="family-name" {...field('thirdName')} />
      <FormPhoneInput label="رقم الهاتف" placeholder="01012345678" {...field('phone')} />
      <TextField label="البريد الإلكتروني" icon="mail" valueDirection="ltr" value={user.email} disabled>
        <AppText style={styles.hint}>البريد الإلكتروني مؤكد ومرتبط بتسجيل الدخول واستعادة الحساب، ولا يمكن تعديله من هنا.</AppText>
      </TextField>
      <FormAlert message={formError} />
      <View style={styles.actions}>
        <Button variant="strong" label="حفظ التعديلات" loading={submitting} onPress={submit} />
        <Button variant="secondary" label="إلغاء" disabled={submitting} onPress={close} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8, 26, 51, 0.6)' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.md },
  card: { alignSelf: 'center', width: '100%', maxWidth: 480, gap: spacing.sm, padding: spacing.lg, borderRadius: 24, backgroundColor: colors.background },
  title: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: colors.textPrimary },
  hint: { alignSelf: 'stretch', marginTop: 4, fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  actions: { gap: spacing.xs, marginTop: spacing.xxs },
});

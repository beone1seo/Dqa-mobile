import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, type ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { profileApi, type ProfileData } from '@/api/profile';
import { FormPhoneInput, FormTextField } from '@/components/form/form-inputs';
import { DirectionView } from '@/components/ui/direction-view';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { useAuth } from '@/context/auth-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { ANNUAL_TRANSACTION_VOLUMES } from '@/features/auth/validation';
import { DOCS, DocumentsHeader, DocumentsMessage, PillButton, TextAction } from '@/features/documents/components/document-parts';
import { FormAccountType, ProfileBanner, ProfileCard, ProfileSkeleton } from '@/features/profile/components/profile-parts';
import {
  ESTABLISHMENT_FIELDS,
  establishmentSchema,
  PROFILE_LIMITS,
  toEstablishmentChanges,
  toEstablishmentValues,
  type EstablishmentValues,
} from '@/features/profile/profile-fields';
import { announceProfileSaved, useProfile } from '@/features/profile/use-profile';
import { FormOptionSelect } from '@/features/reviews/components/option-select';
import { ACCOUNTING_STATUSES, COMPANY_ROLES, LEGAL_ENTITIES } from '@/features/reviews/reviews-meta';

const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

/**
 * "استكمال البيانات" (design dqa_profile.html) with the customer questions of the requirements PDF
 * (p.24). The form starts from the saved profile and is sent with PATCH /api/profile.
 */
export default function CompleteProfileScreen() {
  const insets = useSafeAreaInsets();
  const { status, data, error, refresh } = useProfile();
  const load = useCallback(() => void refresh(), [refresh]);
  useEffect(load, [load]);

  let body: ReactElement;
  if (data) body = <CompleteForm data={data} />;
  else if (status === 'error') body = <DocumentsMessage icon="error" title="تعذر تحميل بياناتك" text={error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={load} />} />;
  else body = <ProfileSkeleton />;

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="استكمال البيانات" onBack={back} />
      </View>
      <KeyboardAwareScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]} showsVerticalScrollIndicator={false}>
        {body}
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

function CompleteForm({ data }: { data: ProfileData }) {
  const { updateUser } = useAuth();
  const { field, values, submit, submitting, formError } = useAuthForm<EstablishmentValues>({
    schema: establishmentSchema,
    defaultValues: toEstablishmentValues(data),
    apiFields: ESTABLISHMENT_FIELDS,
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { legalEntity: ['companyName', 'taxRegistrationNumber'] },
    onValid: async (form) => {
      const saved = await profileApi.update(toEstablishmentChanges(form));
      updateUser(saved.user);
      announceProfileSaved('تم حفظ بياناتك بنجاح!');
      back();
    },
  });
  // Not established yet: the trade name and the tax number are not expected.
  const optional = values.legalEntity === 'not_established' ? ' (اختياري)' : '';

  return (
    <>
      <ProfileBanner
        icon="badge"
        title="أضف بياناتك الناقصة"
        text="اختر نوع الحساب وأكمل البيانات المطلوبة لتسهيل تجهيز ملفاتك الضريبية والقانونية مع فريق دقة."
      />
      <ProfileCard title="اختر نوع الحساب">
        <FormAccountType {...field('accountType')} />
      </ProfileCard>
      <ProfileCard title="بيانات المنشأة">
        <View style={styles.fields}>
          <FormOptionSelect label="صفتك في الشركة" options={COMPANY_ROLES} placeholder="اختر صفتك" {...field('companyRole')} />
          <FormOptionSelect label="الكيان القانوني الحالي" options={LEGAL_ENTITIES} optional {...field('legalEntity')} />
          <FormTextField label={`اسم الشركة أو النشاط${optional}`} placeholder="مثال: شركة النور للتجارة والتوريدات" maxLength={PROFILE_LIMITS.companyName} {...field('companyName')} />
          <FormTextField
            label={`رقم التسجيل الضريبي (9 أرقام)${optional}`}
            placeholder="مثال: 123-456-789"
            keyboardType="numbers-and-punctuation"
            valueDirection="ltr"
            maxLength={15}
            {...field('taxRegistrationNumber')}
          />
          <FormTextField label="رقم السجل التجاري (اختياري)" placeholder="أدخل رقم السجل التجاري إن وجد" keyboardType="number-pad" maxLength={30} {...field('commercialRegisterNumber')} />
          <FormTextField label="المأمورية الضريبية التابع لها (اختياري)" maxLength={PROFILE_LIMITS.taxOffice} {...field('taxOffice')} />
          <FormTextField label="المحافظة / عنوان المقر" placeholder="مثال: القاهرة — مدينة نصر" maxLength={PROFILE_LIMITS.headquarters} {...field('headquarters')} />
          <FormPhoneInput label="رقم هاتف إضافي (اختياري)" placeholder="01000000000" {...field('additionalPhone')} />
          <FormOptionSelect label="متوسط حجم التعاملات السنوية" options={ANNUAL_TRANSACTION_VOLUMES} optional {...field('annualTransactionVolume')} />
          <FormOptionSelect label="الوضع المحاسبي الحالي" options={ACCOUNTING_STATUSES} optional {...field('accountingStatus')} />
        </View>
      </ProfileCard>
      <FormAlert message={formError} />
      <View style={styles.actions}>
        <PillButton label="حفظ واستكمال البيانات" icon="check_circle" loading={submitting} onPress={submit} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.md },
  fields: { gap: spacing.md, marginTop: spacing.xs },
  actions: { flexDirection: 'row' },
});

import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState, type ReactElement } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProfileData } from '@/api/profile';
import { useTabBarInset } from '@/components/navigation/bottom-tab-bar';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Toast } from '@/components/ui/toast';
import { useAuth } from '@/context/auth-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { ANNUAL_TRANSACTION_VOLUMES } from '@/features/auth/validation';
import { DOCS, DocumentsHeader, DocumentsMessage, TextAction } from '@/features/documents/components/document-parts';
import { openLegalDocument, useLegalLabels } from '@/features/legal/components/legal-links';
import { LogoutDialog } from '@/features/profile/components/logout-dialog';
import { NotificationsSwitch, ProfileCard, ProfileHero, ProfileLink, ProfileRow, ProfileSkeleton } from '@/features/profile/components/profile-parts';
import { ACCOUNT_TYPES, fullNameOf, localPhone } from '@/features/profile/profile-fields';
import { takeProfileNotice, useProfile } from '@/features/profile/use-profile';
import { ACCOUNTING_STATUSES, COMPANY_ROLES, labelOf, LEGAL_ENTITIES } from '@/features/reviews/reviews-meta';

const openComplete = () => router.push('/profile/complete');

/** Establishment details that have a value ("بيانات المنشأة"). */
function establishmentRows({ user, profile }: ProfileData) {
  const rows: { label: string; value: string | null; ltr?: boolean }[] = [
    { label: 'نوع الحساب', value: labelOf(ACCOUNT_TYPES, profile.accountType) },
    { label: 'صفتك في الشركة', value: labelOf(COMPANY_ROLES, profile.companyRole) },
    { label: 'اسم الشركة أو النشاط', value: profile.companyName },
    { label: 'الكيان القانوني الحالي', value: labelOf(LEGAL_ENTITIES, profile.legalEntity) },
    { label: 'رقم التسجيل الضريبي', value: profile.taxRegistrationNumber, ltr: true },
    { label: 'رقم السجل التجاري', value: profile.commercialRegisterNumber, ltr: true },
    { label: 'المأمورية الضريبية', value: profile.taxOffice },
    { label: 'المحافظة / عنوان المقر', value: profile.headquarters },
    { label: 'رقم هاتف إضافي', value: localPhone(profile.additionalPhone), ltr: true },
    { label: 'متوسط حجم التعاملات السنوية', value: labelOf(ANNUAL_TRANSACTION_VOLUMES, user.annualTransactionVolume) },
    { label: 'الوضع المحاسبي الحالي', value: labelOf(ACCOUNTING_STATUSES, profile.accountingStatus) },
  ];
  return rows.filter((row): row is { label: string; value: string; ltr?: boolean } => !!row.value);
}

/**
 * "حسابي" (design dqa_profile_mobile_app.html): the signed-in user's own data from GET /api/profile,
 * refreshed on focus; account settings, notifications, legal documents and sign-out. Guests get the
 * sign-in prompt, as on "مستنداتي".
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const profile = useProfile();
  const { refresh, data } = profile;
  const legalLabels = useLegalLabels();
  const bottomPadding = useTabBarInset(spacing.lg);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const [leaving, setLeaving] = useState(false);
  const closeLogout = useCallback(() => setLeaving(false), []);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      const saved = takeProfileNotice();
      if (saved) setNotice(saved);
      void refresh();
    }, [signedIn, refresh]),
  );

  const back = useCallback(() => router.navigate('/'), []);

  let content: ReactElement | null = null;
  if (!signedIn) {
    content = (
      <DocumentsMessage
        icon="person"
        title="سجّل الدخول لعرض حسابك"
        text="بياناتك وإعدادات حسابك تظهر هنا بعد تسجيل الدخول."
        action={<TextAction label="تسجيل الدخول" onPress={() => void auth.logout()} />}
      />
    );
  } else if (profile.status === 'error') {
    content = <DocumentsMessage icon="error" title="تعذر تحميل بياناتك" text={profile.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />;
  } else if (!data) {
    content = <ProfileSkeleton />;
  } else {
    const rows = establishmentRows(data);
    content = (
      <>
        <ProfileHero user={data.user} onEdit={() => router.push('/profile/edit')} />
        {!data.completion.complete && (
          <ProfileLink highlight icon="person_add" title="استكمال البيانات الناقصة" text="اختر نوع الحساب وأضف بيانات شركتك أو نشاطك" onPress={openComplete} />
        )}
        <ProfileCard title="البيانات الشخصية">
          <ProfileRow icon="person" label="الاسم بالكامل" value={fullNameOf(data.user)} />
          <ProfileRow icon="call" label="رقم الهاتف" value={localPhone(data.user.phone)} ltr />
          <ProfileRow icon="mail" label="البريد الإلكتروني" value={data.user.email} ltr />
        </ProfileCard>
        {rows.length > 0 && (
          <ProfileCard title="بيانات المنشأة" action={<TextAction label="تعديل" onPress={openComplete} />}>
            {rows.map((row) => (
              <ProfileRow key={row.label} {...row} />
            ))}
          </ProfileCard>
        )}
      </>
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="حسابي" onBack={back} />
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          signedIn ? <RefreshControl refreshing={profile.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} /> : undefined
        }>
        {content}
        {signedIn && (
          <ProfileCard title="إعدادات الحساب والأمان">
            <ProfileLink icon="lock" title="تغيير كلمة المرور" onPress={() => router.push('/profile/change-password')} />
            <ProfileLink icon="assignment" title="طلباتي" onPress={() => router.navigate('/requests')} />
            <ProfileLink icon="folder_open" title="مستنداتي" onPress={() => router.navigate('/documents')} />
            <ProfileLink icon="chat" title="رسائلي مع دقة" onPress={() => router.push('/messages')} />
          </ProfileCard>
        )}
        <ProfileCard>
          <NotificationsSwitch />
          <ProfileLink icon="verified_user" title={legalLabels.privacy} onPress={() => openLegalDocument('privacy', 'page')} />
          <ProfileLink icon="gavel" title={legalLabels.terms} onPress={() => openLegalDocument('terms', 'page')} />
        </ProfileCard>
        {signedIn && <Button variant="secondary" icon="logout" label="تسجيل الخروج" onPress={() => setLeaving(true)} />}
      </ScrollView>
      <LogoutDialog visible={leaving} onClose={closeLogout} />
      {notice && <Toast message={notice} onHide={hideNotice} durationMs={5000} />}
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.md },
});

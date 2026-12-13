import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiClientError } from '@/api';
import type { QuestionnaireAnswer, ServiceQuestionnaireData } from '@/api/catalog';
import { reviewsApi, type ReviewProfileDefaults, type ReviewRequestSummary } from '@/api/reviews';
import { FormPhoneInput, FormTextArea, FormTextField } from '@/components/form/form-inputs';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { TextAction } from '@/features/documents/components/document-parts';
import { errorMessage } from '@/features/documents/use-documents';
import { FormOptionSelect } from '@/features/reviews/components/option-select';
import { COMPANY_ROLES, newClientKey, REVIEW_LIMITS } from '@/features/reviews/reviews-meta';

import { BOOKING_FIELDS, bookingSchema, hasBookingDetails, toBookingValues, toProfileInput, withFormFieldNames, type BookingValues } from '../booking-form';
import { QST } from '../styles';
import { ChoiceCard, FlowButton } from './questionnaire-parts';

type Method = ServiceQuestionnaireData['popup']['contactMethods'][number]['value'];
type Defaults = Partial<ReviewProfileDefaults['profile']>;

const METHOD_ICONS: Record<Method, IconName> = { call: 'call', whatsapp: 'chat', office: 'event_available' };

/** The answers no longer match the questions (an admin changed them): they have to be answered again. */
const STALE = new Set(['QUESTIONNAIRE_CHANGED', 'QUESTIONNAIRE_INCOMPLETE', 'QUESTIONNAIRE_UNAVAILABLE']);

type Props = {
  flow: ServiceQuestionnaireData;
  answers: readonly QuestionnaireAnswer[];
  onClose: () => void;
  onCreated: (request: ReviewRequestSummary) => void;
  /** The questions changed meanwhile: load them again. */
  onChanged: () => void;
};

/**
 * Final popup of a service's questions (design: mobile screen 21): how the customer wants to be
 * contacted, then the required details that are not known yet. Confirming creates the request.
 */
export function BookingDialog({ visible, ...props }: Props & { visible: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={props.onClose} statusBarTranslucent>
      {visible && <Booking {...props} />}
    </Modal>
  );
}

function Booking({ flow, answers, onClose, onCreated, onChanged }: Props) {
  const insets = useSafeAreaInsets();
  const { contactMethods, title } = flow.popup;
  const [method, setMethod] = useState<Method | null>(contactMethods.length === 1 ? contactMethods[0]!.value : null);
  const [defaults, setDefaults] = useState<Defaults | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const attempt = useRef({ content: '', key: '' });

  // Details known from the account and earlier requests. Without them everything is asked.
  useEffect(() => {
    let active = true;
    reviewsApi.profileDefaults().then(
      ({ profile }) => active && setDefaults(profile),
      () => active && setDefaults({}),
    );
    return () => {
      active = false;
    };
  }, []);

  /** Throws the API error (the details form shows it on its fields). */
  const send = async (values: BookingValues) => {
    const description = values.description.trim();
    const body = {
      serviceId: flow.service.id,
      answers: [...answers],
      contactPreference: method!,
      profile: toProfileInput(defaults, values),
      ...(description && { description }),
    };
    // The same request sent again (a retry after a lost answer) keeps its key: saved once.
    const content = JSON.stringify(body);
    if (attempt.current.content !== content) attempt.current = { content, key: newClientKey() };
    setBusy(true);
    try {
      const { request } = await reviewsApi.createFromQuestionnaire({ clientKey: attempt.current.key, ...body });
      onCreated(request);
    } catch (failure) {
      setBusy(false);
      if (isApiClientError(failure) && failure.code && STALE.has(failure.code)) {
        setError(failure.message);
        setStale(true);
      }
      throw withFormFieldNames(failure);
    }
  };

  const confirm = async () => {
    setError(null);
    if (!hasBookingDetails(defaults)) return setAsking(true);
    try {
      return await send(toBookingValues(defaults));
    } catch (failure) {
      // Something the server does not accept in the saved details: let the customer correct it.
      if (isApiClientError(failure) && failure.status === 422) setAsking(true);
      return setError(errorMessage(failure, 'تعذر إرسال الطلب، حاول مرة أخرى'));
    }
  };

  let content;
  if (stale) {
    content = (
      <>
        <FormAlert message={error} />
        <View style={styles.row}>
          <FlowButton label="تحديث الأسئلة" icon="refresh" onPress={onChanged} />
        </View>
      </>
    );
  } else if (asking) {
    content = <DetailsForm defaults={defaults} error={error} onBack={() => setAsking(false)} onSend={send} />;
  } else {
    content = (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.body}>
          {contactMethods.map((item) => (
            <ChoiceCard key={item.value} icon={METHOD_ICONS[item.value] ?? 'support_agent'} label={item.label} selected={item.value === method} disabled={busy} onPress={() => setMethod(item.value)} />
          ))}
        </View>
        <FormAlert message={error} />
        <View style={styles.row}>
          <FlowButton label={busy ? 'جارٍ الإرسال...' : 'تأكيد'} disabled={!method || !defaults} loading={busy} onPress={() => void confirm()} />
        </View>
        {hasBookingDetails(defaults) && !!method && !busy && <TextAction label="تعديل بيانات التواصل أو إضافة ملاحظات" onPress={() => setAsking(true)} />}
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.backdrop, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onClose} accessibilityRole="button" accessibilityLabel="إغلاق" />
      <DirectionView direction="rtl" style={styles.card} accessibilityViewIsModal>
        <View style={styles.head}>
          <AppText style={styles.title} accessibilityRole="header">
            {asking && !stale ? 'بيانات التواصل' : title}
          </AppText>
          <Pressable onPress={onClose} disabled={busy} hitSlop={8} accessibilityRole="button" accessibilityLabel="إغلاق" style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
            <Icon name="close" size={18} />
          </Pressable>
        </View>
        {content}
      </DirectionView>
    </KeyboardAvoidingView>
  );
}

type DetailsFormProps = { defaults: Defaults | null; error: string | null; onBack: () => void; onSend: (values: BookingValues) => Promise<void> };

function DetailsForm({ defaults, error, onBack, onSend }: DetailsFormProps) {
  const { field, submit, submitting, formError } = useAuthForm<BookingValues>({
    schema: bookingSchema,
    defaultValues: toBookingValues(defaults),
    apiFields: BOOKING_FIELDS,
    onValid: onSend,
  });
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <AppText style={styles.text}>محتاجين البيانات دي عشان فريق دقة يقدر يتواصل معاك ويجهز طلبك.</AppText>
      <FormTextField label="الاسم بالكامل" icon="person" autoComplete="name" maxLength={120} {...field('fullName')} />
      <FormPhoneInput label="رقم الموبايل" placeholder="01XXXXXXXXX" {...field('phone')} />
      <FormOptionSelect label="صفتك في الشركة" placeholder="اختر صفتك في الشركة" options={COMPANY_ROLES} {...field('companyRole')} />
      <FormTextField label="المحافظة" icon="location_on" maxLength={60} {...field('governorate')} />
      <FormTextField label="اسم الشركة (اختياري)" icon="business_center" maxLength={120} {...field('companyName')} />
      <FormTextArea label="ملاحظات (اختياري)" minLines={3} maxLength={REVIEW_LIMITS.descriptionMax} {...field('description')} />
      <FormAlert message={formError ?? error} />
      <View style={styles.row}>
        <FlowButton outline label="السابق" disabled={submitting} onPress={onBack} />
        <FlowButton label={submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب'} loading={submitting} onPress={submit} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  backdrop: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.md, backgroundColor: 'rgba(8, 26, 51, 0.5)' },
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    flexShrink: 1,
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 24,
    backgroundColor: colors.background,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 28, color: palette.navy700 },
  close: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: QST.gray },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: spacing.sm },
  text: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  row: { flexDirection: 'row', gap: spacing.sm },
});

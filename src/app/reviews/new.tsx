import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { documentsApi, type CustomerDocument } from '@/api/documents';
import { reviewsApi, type ReviewRequestSummary } from '@/api/reviews';
import { openMyRequests } from '@/features/requests/navigation';
import { FormPhoneInput, FormTextArea, FormTextField } from '@/components/form/form-inputs';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, pageGutter, palette, radius, spacing } from '@/design-system';
import { DOCS, DocumentsHeader, PillButton, TextAction } from '@/features/documents/components/document-parts';
import { ExistingDocumentsPicker, NewUploadsPanel } from '@/features/reviews/components/document-attach';
import { FormOptionSelect, FormRadioCards } from '@/features/reviews/components/option-select';
import { ErrorNote, InfoRow, OutlinePill, ProgressBar, SectionCard, StatusBadge } from '@/features/reviews/components/review-parts';
import {
  defaultsToValues,
  EMPTY_REQUEST_FORM,
  isObjectId,
  mapServerErrors,
  REQUEST_STEPS,
  requestFormSchema,
  toCreateBody,
  type RequestFormValues,
} from '@/features/reviews/request-form';
import {
  ACCOUNTING_STATUSES,
  COMPANY_ROLES,
  CONTACT_PREFERENCES,
  LEGAL_ENTITIES,
  labelOf,
  newClientKey,
  REVIEW_LIMITS,
  TRANSACTION_VOLUMES,
} from '@/features/reviews/reviews-meta';
import { useDocumentUploads } from '@/features/reviews/use-document-uploads';

type Params = { serviceId?: string; serviceTitle?: string; documentIds?: string | string[] };

const DOCUMENTS_STEP = 3;
const SUMMARY_STEP = REQUEST_STEPS.length - 1;

/**
 * "طلب مراجعة مستندات": the customer sends documents to DQA for a (free, preliminary) review.
 * Entries: a service screen (A: `serviceId` / `serviceTitle`), "مستنداتي" (B: `documentIds`
 * preselected) or the requests list (C: a general request).
 *
 * One React Hook Form form across five steps (details, profile snapshot, contact preference,
 * documents, summary). New files are uploaded first with POST /api/documents (progress, retry,
 * remove), then the request is sent with their ids. The submission carries a `clientKey` created
 * once for this form session and reused on every retry, so a repeated send never creates a second
 * request. 422 field errors land on their fields (e.g. "profile.phone") and open their step.
 */
export default function NewReviewRequestScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<Params>();
  const serviceId = isObjectId(params.serviceId) ? params.serviceId : null;
  const serviceTitle = typeof params.serviceTitle === 'string' && params.serviceTitle.trim() ? params.serviceTitle.trim().slice(0, 160) : null;
  const preselected = useMemo(() => {
    const raw = Array.isArray(params.documentIds) ? params.documentIds.join(',') : (params.documentIds ?? '');
    return [...new Set(raw.split(',').filter(isObjectId))].slice(0, REVIEW_LIMITS.documentsPerCall);
    // Read once: the selection then belongs to the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generated once per form session and reused on retry (idempotent submit).
  const [clientKey] = useState(newClientKey);
  const [step, setStep] = useState(0);
  const [created, setCreated] = useState<ReviewRequestSummary | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [defaultsState, setDefaultsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [defaultsAttempt, setDefaultsAttempt] = useState(0);
  const [known, setKnown] = useState<Record<string, CustomerDocument>>({});
  const uploads = useDocumentUploads();

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema) as Resolver<RequestFormValues>,
    defaultValues: {
      ...EMPTY_REQUEST_FORM,
      // A service the backend could not be told by id (the public catalogue may not expose ids):
      // the request is sent as a general one, with the service named in the (editable) description.
      description: !serviceId && serviceTitle ? `بخصوص خدمة: ${serviceTitle}\n` : '',
      documentIds: preselected,
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });
  const { control, trigger, handleSubmit, setError, clearErrors, getFieldState, setValue, getValues, formState } = form;
  const submitting = formState.isSubmitting;
  const documentIds = useWatch({ control, name: 'documentIds' });
  const values = useWatch({ control });

  // Prefill (GET /profile-defaults): only fields the customer has not changed yet.
  useEffect(() => {
    let active = true;
    reviewsApi
      .profileDefaults()
      .then((defaults) => {
        if (!active) return;
        const prefill = defaultsToValues(defaults);
        for (const [key, value] of Object.entries(prefill.profile) as [keyof RequestFormValues['profile'], string | null][]) {
          const name = `profile.${key}` as const;
          if (!getFieldState(name).isDirty && value !== null && value !== '') setValue(name, value as never, { shouldDirty: false });
        }
        if (!getFieldState('contactPreference').isDirty && prefill.contactPreference) setValue('contactPreference', prefill.contactPreference, { shouldDirty: false });
        setDefaultsState('ready');
      })
      .catch(() => active && setDefaultsState('error'));
    return () => {
      active = false;
    };
  }, [defaultsAttempt, getFieldState, setValue]);

  // Documents passed from "مستنداتي": confirm they exist (names for the summary); drop the others.
  useEffect(() => {
    if (!preselected.length) return;
    let active = true;
    void Promise.allSettled(preselected.map((id) => documentsApi.get(id))).then((results) => {
      if (!active) return;
      const found: Record<string, CustomerDocument> = {};
      results.forEach((result) => {
        if (result.status === 'fulfilled') found[result.value.document.id] = result.value.document;
      });
      setKnown((current) => ({ ...current, ...found }));
      const missing = results.some((result) => result.status === 'rejected' && (result.reason as { status?: number })?.status === 404);
      if (missing) setValue('documentIds', getValues('documentIds').filter((id) => !preselected.includes(id) || found[id]));
    });
    return () => {
      active = false;
    };
  }, [preselected, getValues, setValue]);

  const rememberDocuments = useCallback((documents: CustomerDocument[]) => {
    setKnown((current) => {
      const next = { ...current };
      for (const document of documents) next[document.id] = document;
      return next;
    });
  }, []);

  const allDocumentIds = useMemo(() => [...new Set([...(documentIds ?? []), ...uploads.uploadedIds])], [documentIds, uploads.uploadedIds]);
  const remainingSlots = REVIEW_LIMITS.documentsPerCall - allDocumentIds.length - uploads.items.filter((item) => item.status !== 'done').length;

  const back = () => {
    if (!created && step > 0) {
      setStep((s) => s - 1);
      return;
    }
    if (router.canGoBack()) router.back();
    else openMyRequests();
  };

  /** The documents step: at least one, all uploads finished, at most 20. */
  const checkDocuments = (): boolean => {
    clearErrors('documentIds');
    let message: string | null = null;
    if (uploads.uploading) message = 'انتظر حتى يكتمل رفع الملفات';
    else if (uploads.failed) message = 'أعد رفع الملفات التي تعذر رفعها أو أزلها من القائمة';
    else if (!allDocumentIds.length) message = 'أرفق مستنداً واحداً على الأقل (اختر من مستنداتك أو ارفع ملفاً جديداً)';
    else if (allDocumentIds.length > REVIEW_LIMITS.documentsPerCall) message = `يمكن إرفاق ${REVIEW_LIMITS.documentsPerCall} مستنداً كحد أقصى`;
    if (message) setError('documentIds', { type: 'manual', message });
    return !message;
  };

  const next = async () => {
    setFormError(null);
    const fields = REQUEST_STEPS[step]!.fields;
    const valid = step === DOCUMENTS_STEP ? checkDocuments() : fields.length ? await trigger(fields, { shouldFocus: true }) : true;
    if (!valid) return;
    setStep((s) => Math.min(SUMMARY_STEP, s + 1));
  };

  const send = handleSubmit(
    async (data) => {
      if (!checkDocuments()) {
        setStep(DOCUMENTS_STEP);
        return;
      }
      setFormError(null);
      try {
        const { request } = await reviewsApi.create(toCreateBody(data, { clientKey, serviceId, documentIds: allDocumentIds }));
        setCreated(request);
      } catch (error) {
        const mapped = mapServerErrors(error);
        for (const [field, message] of mapped.fields) setError(field, { type: 'server', message });
        setFormError(mapped.formError);
        const code = (error as { code?: string | null }).code;
        if (mapped.step !== null) setStep(mapped.step);
        else if (code === 'DOCUMENT_NOT_FOUND') setStep(DOCUMENTS_STEP);
      }
    },
    (errors) => {
      const steps = Object.keys(errors).map((key) =>
        REQUEST_STEPS.findIndex((s) => s.fields.some((field) => field === key || field.startsWith(`${key}.`))),
      );
      const first = Math.min(...steps.filter((index) => index >= 0));
      if (Number.isFinite(first)) setStep(first);
      setFormError('يرجى تصحيح الحقول المحددة');
    },
  );

  // ------------------------------------------------------------ success

  if (created) {
    return (
      <DirectionView direction="rtl" style={styles.root}>
        <StatusBar style="dark" />
        <View style={[styles.top, { paddingTop: insets.top }]}>
          <DocumentsHeader title="تم إرسال الطلب" subtitle="سيراجع فريق دقة مستنداتك ويتواصل معك" onBack={openMyRequests} />
        </View>
        <View style={[styles.content, styles.success]}>
          <View style={styles.successIcon}>
            <Icon name="check_circle" size={36} color="accentStrong" />
          </View>
          <AppText style={styles.successTitle} accessibilityRole="header">
            تم إرسال طلبك بنجاح
          </AppText>
          <AppText style={styles.successNumber}>{created.number}</AppText>
          <StatusBadge status={created.status} label={created.statusLabel} />
          <AppText style={styles.successText}>{'تابع حالة طلبك من "طلباتي"، وسنرسل لك إشعاراً عند أي تحديث.'}</AppText>
          <View style={styles.row}>
            <PillButton label="عرض الطلب" icon="visibility" onPress={() => router.replace({ pathname: '/reviews/[id]', params: { id: created.id } })} />
          </View>
          <View style={styles.row}>
            <OutlinePill label="طلباتي" icon="assignment" onPress={openMyRequests} />
          </View>
        </View>
      </DirectionView>
    );
  }

  // ------------------------------------------------------------ steps

  const v = values as RequestFormValues;
  const contactLabel = labelOf(CONTACT_PREFERENCES, v.contactPreference);

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="طلب مراجعة مستندات" subtitle="أرسل مستنداتك لفريق دقة لمراجعتها مبدئياً" onBack={back} />
      </View>
      <KeyboardAwareScrollView
        key={step}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.stepHead} accessible accessibilityLabel={`الخطوة ${step + 1} من ${REQUEST_STEPS.length}: ${REQUEST_STEPS[step]!.title}`}>
          <AppText style={styles.stepCount}>{`الخطوة ${step + 1} من ${REQUEST_STEPS.length}`}</AppText>
          <AppText style={styles.stepTitle}>{REQUEST_STEPS[step]!.title}</AppText>
          <ProgressBar value={(step + 1) / REQUEST_STEPS.length} />
        </View>

        {step === 0 && (
          <SectionCard title="الخدمة والتفاصيل" icon="fact_check">
            <View style={styles.service}>
              <Icon name={serviceTitle ? 'business_center' : 'description'} size={20} color="accentStrong" />
              <View style={styles.flex}>
                <AppText style={styles.serviceLabel}>الخدمة</AppText>
                <AppText style={styles.serviceTitle}>{serviceTitle ?? (serviceId ? 'الخدمة المختارة' : 'طلب مراجعة عام (بدون خدمة محددة)')}</AppText>
              </View>
            </View>
            <FormTextArea
              control={control}
              name="description"
              label="وصف الطلب (اختياري)"
              placeholder="اكتب باختصار ما تحتاجه من المراجعة أو تفاصيل وضعك…"
              maxLength={REVIEW_LIMITS.descriptionMax}
              minLines={4}
            />
            <FormTextField
              control={control}
              name="noticeReceivedAt"
              label="تاريخ استلام الإخطار أو المطالبة (اختياري)"
              placeholder="2026-03-15"
              icon="calendar_today"
              keyboardType="numbers-and-punctuation"
              valueDirection="ltr"
              valueAlign="left"
              maxLength={10}
            />
            <AppText style={styles.hint}>اكتب التاريخ إن كان طلبك بخصوص إخطار أو مطالبة من جهة حكومية (سنة-شهر-يوم).</AppText>
          </SectionCard>
        )}

        {step === 1 && (
          <SectionCard title="بياناتك وبيانات شركتك" icon="person">
            <View style={styles.note}>
              <Icon name="info" size={18} color="accent" />
              <AppText style={styles.noteText}>هذه البيانات تُحفظ مع هذا الطلب فقط، ولا يتم تعديل بيانات حسابك.</AppText>
            </View>
            {defaultsState === 'loading' ? (
              <SkeletonGroup label="جارٍ تحميل بياناتك" style={styles.fields}>
                {[0, 1, 2, 3].map((index) => (
                  <View key={index} style={styles.fields}>
                    <SkeletonText lineHeight={20} width="30%" />
                    <SkeletonText lineHeight={44} width="100%" />
                  </View>
                ))}
              </SkeletonGroup>
            ) : (
              <>
                {defaultsState === 'error' && (
                  <View style={styles.inlineError}>
                    <AppText style={styles.inlineErrorText}>تعذر تحميل بياناتك المحفوظة، يمكنك كتابتها يدوياً.</AppText>
                    <TextAction
                      label="إعادة المحاولة"
                      onPress={() => {
                        setDefaultsState('loading');
                        setDefaultsAttempt((attempt) => attempt + 1);
                      }}
                    />
                  </View>
                )}
                <FormTextField control={control} name="profile.fullName" label="الاسم بالكامل" icon="person" maxLength={120} autoComplete="name" />
                <FormOptionSelect control={control} name="profile.companyRole" label="صفتك في الشركة" options={COMPANY_ROLES} placeholder="اختر صفتك" />
                <FormPhoneInput control={control} name="profile.phone" label="رقم الموبايل" placeholder="01012345678" maxLength={16} />
                <FormTextField control={control} name="profile.governorate" label="المحافظة" maxLength={60} />
                <FormTextField control={control} name="profile.area" label="المنطقة (اختياري)" maxLength={80} />
                <FormTextField control={control} name="profile.companyName" label="اسم الشركة (اختياري)" maxLength={120} />
                <FormTextField control={control} name="profile.businessActivity" label="النشاط التجاري (اختياري)" maxLength={160} />
                <FormTextField control={control} name="profile.taxOffice" label="المأمورية الضريبية (اختياري)" maxLength={120} />
                <FormOptionSelect control={control} name="profile.legalEntity" label="الكيان القانوني الحالي" options={LEGAL_ENTITIES} optional />
                <FormOptionSelect control={control} name="profile.transactionVolume" label="حجم التعاملات السنوية" options={TRANSACTION_VOLUMES} optional />
                <FormOptionSelect control={control} name="profile.accountingStatus" label="الوضع المحاسبي الحالي" options={ACCOUNTING_STATUSES} optional />
              </>
            )}
          </SectionCard>
        )}

        {step === 2 && (
          <SectionCard title="كيف تفضل أن نتواصل معك؟" icon="headset_mic">
            <FormRadioCards control={control} name="contactPreference" label="طريقة التواصل المفضلة" options={CONTACT_PREFERENCES} />
          </SectionCard>
        )}

        {step === DOCUMENTS_STEP && (
          <>
            <SectionCard title="اختر من مستنداتك" icon="folder_open">
              <ExistingDocumentsPicker
                selected={documentIds ?? []}
                exclude={new Set(uploads.uploadedIds)}
                disabled={submitting}
                onLoaded={rememberDocuments}
                onToggle={(document) => {
                  rememberDocuments([document]);
                  const current = getValues('documentIds');
                  setValue('documentIds', current.includes(document.id) ? current.filter((id) => id !== document.id) : [...current, document.id]);
                  clearErrors('documentIds');
                }}
              />
            </SectionCard>
            <SectionCard title="أو ارفع مستندات جديدة" icon="cloud_upload">
              <NewUploadsPanel uploads={uploads} disabled={submitting} maxFiles={remainingSlots} />
            </SectionCard>
            <AppText style={styles.counter}>{`المستندات المرفقة: ${allDocumentIds.length} من ${REVIEW_LIMITS.documentsPerCall}`}</AppText>
            {!!formState.errors.documentIds?.message && <ErrorNote message={formState.errors.documentIds.message} />}
          </>
        )}

        {step === SUMMARY_STEP && (
          <>
            <SectionCard title="الطلب" icon="fact_check">
              <InfoRow label="الخدمة" value={serviceTitle ?? (serviceId ? 'الخدمة المختارة' : 'طلب مراجعة عام')} />
              <InfoRow label="الوصف" value={v.description?.trim() || 'بدون وصف'} />
              <InfoRow label="تاريخ استلام الإخطار" value={v.noticeReceivedAt?.trim() || null} />
            </SectionCard>
            <SectionCard title="بياناتك" icon="person">
              <InfoRow label="الاسم" value={v.profile?.fullName} />
              <InfoRow label="الصفة" value={labelOf(COMPANY_ROLES, v.profile?.companyRole)} />
              <InfoRow label="الموبايل" value={v.profile?.phone} />
              <InfoRow label="المحافظة / المنطقة" value={[v.profile?.governorate, v.profile?.area].filter(Boolean).join(' - ')} />
              <InfoRow label="الشركة" value={v.profile?.companyName} />
              <InfoRow label="النشاط" value={v.profile?.businessActivity} />
              <InfoRow label="المأمورية الضريبية" value={v.profile?.taxOffice} />
              <InfoRow label="الكيان القانوني" value={labelOf(LEGAL_ENTITIES, v.profile?.legalEntity)} />
              <InfoRow label="حجم التعاملات" value={labelOf(TRANSACTION_VOLUMES, v.profile?.transactionVolume)} />
              <InfoRow label="الوضع المحاسبي" value={labelOf(ACCOUNTING_STATUSES, v.profile?.accountingStatus)} />
            </SectionCard>
            <SectionCard title="التواصل" icon="headset_mic">
              <InfoRow label="طريقة التواصل المفضلة" value={contactLabel} />
            </SectionCard>
            <SectionCard title={`المستندات (${allDocumentIds.length})`} icon="description">
              {(documentIds ?? []).map((id) => (
                <AppText key={id} numberOfLines={1} style={styles.docLine}>{`• ${known[id]?.name ?? 'مستند من مستنداتي'}`}</AppText>
              ))}
              {uploads.items
                .filter((item) => item.status === 'done')
                .map((item) => (
                  <AppText key={item.key} numberOfLines={1} style={styles.docLine}>{`• ${item.document?.name ?? item.name} (جديد)`}</AppText>
                ))}
            </SectionCard>
          </>
        )}

        <ErrorNote message={formError} />

        <View style={styles.actions}>
          {step < SUMMARY_STEP ? (
            <PillButton label="التالي" icon="arrow_back" onPress={() => void next()} disabled={step === DOCUMENTS_STEP && uploads.uploading} />
          ) : (
            <PillButton label={submitting ? 'جارٍ إرسال الطلب…' : 'إرسال الطلب'} icon="send" loading={submitting} onPress={() => !submitting && void send()} />
          )}
        </View>
        {step > 0 && (
          <View style={styles.actions}>
            <OutlinePill label="السابق" icon="arrow_forward" onPress={back} disabled={submitting} />
          </View>
        )}
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignSelf: 'stretch' },
  fields: { gap: spacing.xs },
  actions: { flexDirection: 'row' },

  stepHead: { gap: 4 },
  stepCount: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  stepTitle: { fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: colors.textPrimary },

  service: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: DOCS.page },
  serviceLabel: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  serviceTitle: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 21, color: colors.textPrimary },
  hint: { fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary, marginTop: -spacing.xs },
  counter: { fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 19, color: colors.textSecondary },
  docLine: { fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary, writingDirection: 'auto' },

  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  noteText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 19, color: colors.textSecondary },
  inlineError: { alignItems: 'center' },
  inlineErrorText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 19, color: colors.danger },

  success: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: spacing.xxl },
  successIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.peach },
  successTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 19, lineHeight: 30, color: colors.textPrimary },
  successNumber: { fontFamily: fontFamily.latin[700], fontSize: 18, lineHeight: 26, letterSpacing: 1, color: palette.navy700 },
  successText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
});

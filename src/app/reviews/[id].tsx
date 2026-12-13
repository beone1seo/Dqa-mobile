import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { Toast } from '@/components/ui/toast';
import { useInbox } from '@/context/inbox-context';
import { colors, fontFamily, pageGutter, spacing } from '@/design-system';
import { DOCS, DocumentsHeader, DocumentsMessage, TextAction } from '@/features/documents/components/document-parts';
import { AppointmentCard } from '@/features/requests/components/message-extras';
import { openMyRequests } from '@/features/requests/navigation';
import { AnswersSection, DocumentsSection, FilesSection, MessagesSection, OffersSection, TimelineSection } from '@/features/reviews/components/request-detail-parts';
import { ActionRequiredTag, InfoRow, RequestDetailSkeleton, SectionCard, StatusBadge } from '@/features/reviews/components/review-parts';
import { isObjectId } from '@/features/reviews/request-form';
import { formatDate, labelOf, TRANSACTION_VOLUMES } from '@/features/reviews/reviews-meta';
import { useReviewRequest } from '@/features/reviews/use-review-request';

/**
 * One request of the customer, a questionnaire's or a document review (GET /api/review-requests/:id):
 * header (kind, number, service, date, status), what DQA asks for, the appointment, quotations
 * (accept / reject the open one), messages and replies, the attached documents (add more while
 * allowed), reports and deliverables, the questionnaire's answers, the status timeline and the
 * contact details sent with the request. Every action answers the full request, which replaces
 * what is on screen. Opened from "طلباتي", after sending a request, from "مستنداتي" and from
 * notifications; ?focus=documents goes straight to the documents with their upload form open.
 */
export default function ReviewRequestScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; focus?: string }>();
  const id = isObjectId(params.id) ? params.id : '';
  const state = useReviewRequest(id);
  const { refresh } = state;
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  const scroll = useRef<ScrollViewInstance>(null);
  const documentsTop = useRef(0);
  const asked = useRef(params.focus === 'documents');
  const [adding, setAdding] = useState(params.focus === 'documents');
  const latest = useInbox().items[0]?.id;

  useFocusEffect(
    useCallback(() => {
      // `latest`: a new notification can mean this request changed.
      void latest;
      if (id) void refresh();
    }, [id, refresh, latest]),
  );

  const showDocuments = () => scroll.current?.scrollTo({ y: documentsTop.current, animated: true });
  const addDocuments = () => {
    setAdding(true);
    showDocuments();
  };

  const back = useCallback(() => (router.canGoBack() ? router.back() : openMyRequests()), []);
  const detail = state.detail;

  let body;
  if (!id) {
    body = <DocumentsMessage icon="error" title="الطلب غير موجود" text="تحقق من الرابط أو افتح الطلب من قائمة طلباتك." action={<TextAction label="طلباتي" onPress={openMyRequests} />} />;
  } else if (state.status === 'loading' && !detail) {
    body = <RequestDetailSkeleton />;
  } else if (!detail) {
    body = (
      <DocumentsMessage
        icon="error"
        title="تعذر تحميل الطلب"
        text={state.error ?? undefined}
        action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />}
      />
    );
  } else {
    const { request } = detail;
    const infoRequest = request.status === 'info_required' ? [...detail.messages].reverse().find((message) => message.kind === 'info_request') : undefined;
    const profile = request.profile;
    body = (
      <>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <AppText style={styles.number}>{request.number}</AppText>
            <StatusBadge status={request.status} label={request.statusLabel} />
          </View>
          <AppText style={styles.meta}>{request.sourceLabel}</AppText>
          <AppText style={styles.service}>{request.service?.title ?? 'طلب مراجعة عام'}</AppText>
          <View style={styles.metaRow}>
            <Icon name="calendar_today" size={13} color="textSecondary" />
            <AppText style={styles.meta}>{`أُرسل في ${formatDate(request.submittedAt)} · آخر تحديث ${formatDate(request.statusChangedAt)}`}</AppText>
          </View>
          {request.awaitingCustomer && <ActionRequiredTag />}
          {!!request.description && <AppText style={styles.description}>{request.description}</AppText>}
          {!!request.noticeReceivedAt && <AppText style={styles.meta}>{`تاريخ استلام الإخطار: ${formatDate(request.noticeReceivedAt)}`}</AppText>}
        </View>

        {!!state.error && (
          <View style={styles.inlineError}>
            <AppText style={styles.inlineErrorText}>{state.error}</AppText>
            <TextAction label="إعادة المحاولة" onPress={() => void refresh()} />
          </View>
        )}

        {infoRequest && (
          <SectionCard title="مطلوب منك استكمال" icon="notification_important" highlight>
            <AppText style={styles.description}>{infoRequest.body}</AppText>
            <AppText style={styles.meta}>أرسل ردك والمستندات المطلوبة من قسم الرسائل بالأسفل.</AppText>
          </SectionCard>
        )}

        <AppointmentCard appointment={request.appointment} title="موعدك مع مكتب دقة" />
        <OffersSection detail={detail} onDetail={state.replace} onSaved={setNotice} onNotice={setNotice} />
        <MessagesSection detail={detail} onDetail={state.replace} onNotice={setNotice} onAddDocuments={addDocuments} />
        <View
          onLayout={({ nativeEvent }) => {
            documentsTop.current = nativeEvent.layout.y;
            if (!asked.current) return;
            asked.current = false;
            showDocuments();
          }}>
          <DocumentsSection detail={detail} adding={adding} onAdding={setAdding} onDetail={state.replace} onNotice={setNotice} />
        </View>
        <FilesSection requestId={request.id} files={detail.files} onSaved={setNotice} />
        <AnswersSection answers={detail.answers} />
        <TimelineSection timeline={detail.timeline} />

        <SectionCard title="بيانات التواصل المرسلة مع الطلب" icon="headset_mic">
          <InfoRow label="طريقة التواصل المفضلة" value={request.contactPreference.label} />
          <InfoRow label="الاسم" value={profile.fullName} />
          <InfoRow label="الصفة" value={profile.companyRole?.label} />
          <InfoRow label="الموبايل" value={profile.phone} />
          <InfoRow label="المحافظة / المنطقة" value={[profile.governorate, profile.area].filter(Boolean).join(' - ')} />
          <InfoRow label="الشركة" value={profile.companyName} />
          <InfoRow label="النشاط" value={profile.businessActivity} />
          <InfoRow label="المأمورية الضريبية" value={profile.taxOffice} />
          <InfoRow label="الكيان القانوني" value={profile.legalEntity?.label} />
          <InfoRow label="حجم التعاملات" value={labelOf(TRANSACTION_VOLUMES, profile.transactionVolume)} />
          <InfoRow label="الوضع المحاسبي" value={profile.accountingStatus?.label} />
        </SectionCard>
      </>
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title={detail?.request.number ?? 'تفاصيل الطلب'} subtitle="تفاصيل طلبك وحالته" onBack={back} />
      </View>
      <KeyboardAwareScrollView
        scrollRef={scroll}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          id ? <RefreshControl refreshing={state.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} /> : undefined
        }>
        {body}
      </KeyboardAwareScrollView>
      {notice && <Toast message={notice} onHide={hideNotice} durationMs={5000} />}
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.md },
  header: { gap: 6, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  number: { flex: 1, fontFamily: fontFamily.latin[700], fontSize: 16, lineHeight: 24, letterSpacing: 0.5, color: colors.textPrimary },
  service: { fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { flexShrink: 1, fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  description: { fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary, writingDirection: 'auto' },
  inlineError: { alignItems: 'center' },
  inlineErrorText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 19, color: colors.danger },
});

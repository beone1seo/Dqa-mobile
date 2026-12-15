import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { z } from 'zod';

import type { CustomerDocument } from '@/api/documents';
import type { RequestAnswer } from '@/api/requests';
import { reviewsApi, type ReviewAttachedDocument, type ReviewFile, type ReviewMessage, type ReviewOffer, type ReviewRequestDetail, type ReviewTimelineEvent } from '@/api/reviews';
import { FormTextArea } from '@/components/form/form-inputs';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { priceText } from '@/components/ui/indicative-price';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { DOCS, PillButton } from '@/features/documents/components/document-parts';
import { viewDocument } from '@/features/documents/document-files';
import { formatFileSize } from '@/features/documents/documents-meta';
import { errorMessage } from '@/features/documents/use-documents';
import { MessageBlocks } from '@/features/questionnaire/components/message-blocks';
import { AppointmentCard, DestinationButton } from '@/features/requests/components/message-extras';

import { saveReviewFile, viewReviewFile } from '../review-files';
import { formatDate, formatDateTime, formatMoney, REVIEW_LIMITS, timelineText } from '../reviews-meta';
import { useDocumentUploads } from '../use-document-uploads';
import { ExistingDocumentsPicker, NewUploadsPanel } from './document-attach';
import { ErrorNote, OutlinePill, SectionCard } from './review-parts';

type OnDetail = (detail: ReviewRequestDetail) => void;
type Notify = (message: string) => void;

const openError = (title: string) => (error: unknown) => Alert.alert(title, errorMessage(error, 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.'));

// ---------------------------------------------------------------- files

/** A DQA file row: kind, name, size, "عرض" and "تحميل". */
export function ReviewFileRow({ requestId, file, onSaved }: { requestId: string; file: ReviewFile; onSaved: Notify }) {
  return (
    <View style={styles.fileRow}>
      <View style={styles.fileIcon}>
        <Icon name={file.mimeType === 'application/pdf' ? 'picture_as_pdf' : file.mimeType.startsWith('image/') ? 'image' : 'description'} size={20} color="accentStrong" />
      </View>
      <View style={styles.flex}>
        <AppText numberOfLines={2} style={styles.fileName}>
          {file.name}
        </AppText>
        <AppText numberOfLines={1} style={styles.meta}>{`${file.kindLabel} · ${file.fileType} · ${formatFileSize(file.size)}`}</AppText>
        {!!file.description && <AppText style={styles.metaBody}>{file.description}</AppText>}
      </View>
      <IconAction icon="visibility" label={`عرض ${file.name}`} onPress={() => viewReviewFile(requestId, file).catch(openError('تعذر فتح الملف'))} />
      <IconAction
        icon="download"
        label={`تحميل ${file.name}`}
        onPress={() =>
          saveReviewFile(requestId, file)
            .then((result) => result === 'saved' && onSaved('تم حفظ الملف على جهازك'))
            .catch(openError('تعذر تحميل الملف'))
        }
      />
    </View>
  );
}

function IconAction({ icon, label, onPress }: { icon: 'visibility' | 'download'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}>
      <Icon name={icon} size={18} color="textPrimary" />
    </Pressable>
  );
}

export function FilesSection({ requestId, files, onSaved }: { requestId: string; files: ReviewFile[]; onSaved: Notify }) {
  return (
    <SectionCard title="التقارير والملفات من دقة" icon="fact_check">
      {files.length ? (
        files.map((file) => <ReviewFileRow key={file.id} requestId={requestId} file={file} onSaved={onSaved} />)
      ) : (
        <AppText style={styles.empty}>لم يتم إتاحة تقارير أو ملفات لهذا الطلب بعد.</AppText>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------- offers

export function OffersSection({ detail, onDetail, onSaved, onNotice }: { detail: ReviewRequestDetail; onDetail: OnDetail; onSaved: Notify; onNotice: Notify }) {
  const [busy, setBusy] = useState<'accept' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState<ReviewOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { request, offers } = detail;
  if (!offers.length) return null;

  const accept = (offer: ReviewOffer) => {
    Alert.alert('الموافقة على عرض السعر؟', `ستتم الموافقة على العرض (إصدار ${offer.version}) بقيمة ${formatMoney(offer.amount)}، وسيتواصل معك فريق دقة لبدء التنفيذ.`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'موافقة',
        onPress: () => {
          setBusy('accept');
          setError(null);
          reviewsApi
            .acceptOffer(request.id, offer.id)
            .then((next) => {
              onDetail(next);
              onNotice('تم قبول عرض السعر، وسيتواصل معك فريق دقة');
            })
            .catch((failure: unknown) => setError(errorMessage(failure, 'تعذر تسجيل موافقتك، حاول مرة أخرى')))
            .finally(() => setBusy(null));
        },
      },
    ]);
  };

  return (
    <SectionCard title="عروض الأسعار" icon="request_quote" highlight={request.actions.canDecideOffer}>
      {offers.map((offer) => {
        const open = request.actions.canDecideOffer && request.currentOffer?.id === offer.id && offer.status === 'sent' && !offer.expired;
        return (
          <View key={offer.id} style={[styles.offer, open && styles.offerOpen]}>
            <View style={styles.offerHead}>
              <AppText style={styles.offerVersion}>{`عرض السعر · إصدار ${offer.version}`}</AppText>
              <View style={[styles.pill, offer.status === 'accepted' ? styles.pillGood : offer.status === 'sent' && !offer.expired ? styles.pillAction : styles.pillMuted]}>
                <AppText {...SINGLE_LINE_LABEL} style={styles.pillText}>
                  {offer.statusLabel}
                </AppText>
              </View>
            </View>
            <AppText style={styles.amount}>{formatMoney(offer.amount)}</AppText>
            <AppText style={styles.metaLabel}>نطاق العمل</AppText>
            <AppText style={styles.body}>{offer.scope}</AppText>
            {offer.includedServices.length > 0 && (
              <>
                <AppText style={styles.metaLabel}>الخدمات المشمولة</AppText>
                {offer.includedServices.map((item, index) => (
                  <View key={`${index}-${item}`} style={styles.bullet}>
                    <Icon name="check" size={16} color="accentStrong" />
                    <AppText style={[styles.body, styles.flex]}>{item}</AppText>
                  </View>
                ))}
              </>
            )}
            <AppText style={styles.metaLabel}>الرسوم الحكومية</AppText>
            <AppText style={styles.body}>
              {offer.governmentFees.included
                ? 'مشمولة في قيمة العرض'
                : offer.governmentFees.amount !== null
                  ? `غير مشمولة · تقديرياً ${formatMoney(offer.governmentFees.amount)}`
                  : 'غير مشمولة في قيمة العرض'}
              {offer.governmentFees.note ? `\n${offer.governmentFees.note}` : ''}
            </AppText>
            {!!offer.terms && (
              <>
                <AppText style={styles.metaLabel}>الشروط والأحكام</AppText>
                <AppText style={styles.body}>{offer.terms}</AppText>
              </>
            )}
            <AppText style={[styles.meta, offer.expired && styles.danger]}>
              {[`أُرسل في ${formatDate(offer.sentAt)}`, offer.expiresAt ? (offer.expired ? `انتهت صلاحيته في ${formatDate(offer.expiresAt)}` : `صالح حتى ${formatDate(offer.expiresAt)}`) : null]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
            {offer.decision && (
              <AppText style={styles.meta}>
                {`${offer.decision.value === 'accepted' ? 'تمت الموافقة' : 'تم الرفض'} في ${formatDate(offer.decision.at)}${offer.decision.reason ? ` · السبب: ${offer.decision.reason}` : ''}`}
              </AppText>
            )}
            {offer.file && <ReviewFileRow requestId={request.id} file={offer.file} onSaved={onSaved} />}
            {open && (
              <View style={styles.decide}>
                <View style={styles.row}>
                  <PillButton label="موافقة على العرض" icon="check_circle" loading={busy === 'accept'} disabled={!!busy} onPress={() => accept(offer)} />
                </View>
                <View style={styles.row}>
                  <OutlinePill label="رفض العرض" icon="close" danger loading={busy === 'reject'} disabled={!!busy} onPress={() => setRejecting(offer)} />
                </View>
              </View>
            )}
          </View>
        );
      })}
      <ErrorNote message={error} />
      <RejectOfferDialog
        offer={rejecting}
        onClose={() => setRejecting(null)}
        onReject={async (offer, reason) => {
          setBusy('reject');
          setError(null);
          try {
            onDetail(await reviewsApi.rejectOffer(request.id, offer.id, reason));
            onNotice('تم تسجيل رفضك لعرض السعر');
          } finally {
            setBusy(null);
          }
        }}
      />
    </SectionCard>
  );
}

const rejectSchema = z.object({
  reason: z.string().trim().max(REVIEW_LIMITS.rejectReasonMax, `سبب الرفض يجب ألا يزيد عن ${REVIEW_LIMITS.rejectReasonMax} حرف`),
});
type RejectValues = z.infer<typeof rejectSchema>;

/** Confirms the rejection, with an optional reason. */
function RejectOfferDialog({ offer, onClose, onReject }: { offer: ReviewOffer | null; onClose: () => void; onReject: (offer: ReviewOffer, reason?: string) => Promise<void> }) {
  return (
    <Modal visible={!!offer} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {offer && <RejectForm key={offer.id} offer={offer} onClose={onClose} onReject={onReject} />}
    </Modal>
  );
}

function RejectForm({ offer, onClose, onReject }: { offer: ReviewOffer; onClose: () => void; onReject: (offer: ReviewOffer, reason?: string) => Promise<void> }) {
  const { control, handleSubmit, formState } = useForm<RejectValues>({ resolver: zodResolver(rejectSchema) as Resolver<RejectValues>, defaultValues: { reason: '' } });
  const [error, setError] = useState<string | null>(null);
  const saving = formState.isSubmitting;
  const submit = handleSubmit(async ({ reason }) => {
    setError(null);
    try {
      await onReject(offer, reason.trim() || undefined);
      onClose();
    } catch (failure) {
      setError(errorMessage(failure, 'تعذر تسجيل رفضك، حاول مرة أخرى'));
    }
  });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={saving ? undefined : onClose} accessibilityRole="button" accessibilityLabel="إغلاق" />
      <DirectionView direction="rtl" style={styles.dialog}>
        <AppText style={styles.dialogTitle} accessibilityRole="header">
          رفض عرض السعر؟
        </AppText>
        <AppText style={styles.body}>{`سيتم تسجيل رفضك للعرض (إصدار ${offer.version}). يمكنك كتابة السبب ليساعد فريق دقة على تقديم عرض أنسب.`}</AppText>
        <FormTextArea control={control} name="reason" label="سبب الرفض (اختياري)" maxLength={REVIEW_LIMITS.rejectReasonMax} minLines={3} />
        <ErrorNote message={error} />
        <View style={styles.dialogActions}>
          <Button variant="strong" label="تأكيد الرفض" loading={saving} onPress={() => void submit()} />
          <Button variant="secondary" label="إلغاء" disabled={saving} onPress={onClose} />
        </View>
      </DirectionView>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------- documents

const docIcon = (doc: { mimeType: string }) => (doc.mimeType === 'application/pdf' ? 'picture_as_pdf' : 'image');

type DocumentsSectionProps = {
  detail: ReviewRequestDetail;
  /** The upload form is open (the screen opens it when the team asked for documents). */
  adding: boolean;
  onAdding: (adding: boolean) => void;
  onDetail: OnDetail;
  onNotice: Notify;
};

export function DocumentsSection({ detail, adding, onAdding, onDetail, onNotice }: DocumentsSectionProps) {
  const { request, documents } = detail;
  return (
    <SectionCard title={`المستندات المرفقة (${documents.length})`} icon="description">
      {documents.map((doc) => (
        <AttachedDocumentRow key={doc.id} doc={doc} />
      ))}
      {!documents.length && <AppText style={styles.empty}>لا توجد مستندات مرفقة.</AppText>}
      {request.actions.canAddDocuments &&
        (adding ? (
          <AttachForm
            title="إضافة مستندات إلى الطلب"
            excludeIds={documents.map((doc) => doc.id)}
            submitLabel="إضافة المستندات"
            requireDocuments
            onCancel={() => onAdding(false)}
            onSubmit={async ({ documents: attachments }) => {
              onDetail(await reviewsApi.addDocuments(request.id, attachments));
              onAdding(false);
              onNotice('تمت إضافة المستندات إلى الطلب');
            }}
          />
        ) : (
          <View style={styles.row}>
            <OutlinePill label="إضافة مستندات" icon="add_circle" onPress={() => onAdding(true)} />
          </View>
        ))}
    </SectionCard>
  );
}

function AttachedDocumentRow({ doc }: { doc: ReviewAttachedDocument }) {
  return (
    <View style={styles.fileRow}>
      <View style={styles.fileIcon}>
        <Icon name={docIcon(doc)} size={20} color="accentStrong" />
      </View>
      <View style={styles.flex}>
        <AppText numberOfLines={2} style={styles.fileName}>
          {doc.name}
        </AppText>
        <AppText numberOfLines={1} style={styles.meta}>
          {`${doc.docTypeLabel ?? doc.categoryLabel} · ${doc.fileType} · ${doc.stage === 'additional' ? 'مستند إضافي' : 'مع الطلب'} · ${formatDate(doc.addedAt)}`}
        </AppText>
        {!!doc.requestNote && <AppText style={styles.metaBody}>{`ملاحظة: ${doc.requestNote}`}</AppText>}
      </View>
      <IconAction icon="visibility" label={`عرض ${doc.name}`} onPress={() => viewDocument(doc).catch(openError('تعذر فتح المستند'))} />
    </View>
  );
}

// ---------------------------------------------------------------- messages

const replySchema = z.object({
  body: z.string().trim().max(REVIEW_LIMITS.messageMax, `الرسالة يجب ألا تزيد عن ${REVIEW_LIMITS.messageMax} حرف`),
});
type ReplyValues = z.infer<typeof replySchema>;

/**
 * Documents to attach (saved ones and new uploads) and, for replies, the message. `onSubmit`
 * receives the ids to send; errors are shown in the form.
 */
function AttachForm({
  title,
  excludeIds,
  submitLabel,
  withMessage = false,
  allowDocuments = true,
  requireDocuments = false,
  hint,
  onSubmit,
  onCancel,
}: {
  title: string;
  excludeIds: string[];
  submitLabel: string;
  withMessage?: boolean;
  allowDocuments?: boolean;
  requireDocuments?: boolean;
  hint?: string;
  onSubmit: (input: { body?: string; documents: { id: string }[] }) => Promise<void>;
  onCancel?: () => void;
}) {
  const uploads = useDocumentUploads();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Replies: the document picker opens on demand (it loads the customer's documents).
  const [showDocuments, setShowDocuments] = useState(!withMessage);
  const { control, handleSubmit, formState, reset, setError: setFieldError } = useForm<ReplyValues>({
    resolver: zodResolver(replySchema) as Resolver<ReplyValues>,
    defaultValues: { body: '' },
  });
  const sending = formState.isSubmitting;
  const ids = [...new Set([...selected, ...uploads.uploadedIds])];
  const exclude = new Set([...excludeIds, ...uploads.uploadedIds]);
  const remaining = REVIEW_LIMITS.documentsPerCall - ids.length - uploads.items.filter((item) => item.status !== 'done').length;

  const submit = handleSubmit(async ({ body }) => {
    setError(null);
    if (uploads.uploading) return setError('انتظر حتى يكتمل رفع الملفات');
    if (uploads.failed) return setError('أعد رفع الملفات التي تعذر رفعها أو أزلها من القائمة');
    if (requireDocuments && !ids.length) return setError('اختر مستنداً واحداً على الأقل');
    if (withMessage && !body.trim() && !ids.length) return setFieldError('body', { type: 'manual', message: 'اكتب رسالة أو أرفق مستنداً' });
    if (ids.length > REVIEW_LIMITS.documentsPerCall) return setError(`يمكن إرفاق ${REVIEW_LIMITS.documentsPerCall} مستنداً كحد أقصى في المرة الواحدة`);
    try {
      await onSubmit({ ...(body.trim() && { body: body.trim() }), documents: ids.map((id) => ({ id })) });
      reset({ body: '' });
      setSelected([]);
      uploads.reset();
      setShowDocuments(!withMessage);
    } catch (failure) {
      const fields = (failure as { fieldErrors?: Record<string, string> }).fieldErrors ?? {};
      if (fields.body) setFieldError('body', { type: 'server', message: fields.body });
      setError(fields.body ? null : errorMessage(failure, 'تعذر الإرسال، حاول مرة أخرى'));
    }
  });

  return (
    <View style={styles.attach}>
      <AppText style={styles.attachTitle}>{title}</AppText>
      {!!hint && <AppText style={styles.metaBody}>{hint}</AppText>}
      {withMessage && <FormTextArea control={control} name="body" label="رسالتك" placeholder="اكتب ردك أو استفسارك لفريق دقة…" maxLength={REVIEW_LIMITS.messageMax} minLines={3} />}
      {allowDocuments && withMessage && !showDocuments && (
        <View style={styles.row}>
          <OutlinePill label="إرفاق مستندات (اختياري)" icon="add_circle" disabled={sending} onPress={() => setShowDocuments(true)} />
        </View>
      )}
      {allowDocuments && showDocuments && (
        <>
          <AppText style={styles.metaLabel}>{withMessage ? 'إرفاق مستندات (اختياري)' : 'من مستنداتك'}</AppText>
          <ExistingDocumentsPicker
            selected={selected}
            exclude={exclude}
            disabled={sending}
            onToggle={(doc: CustomerDocument) => setSelected((current) => (current.includes(doc.id) ? current.filter((id) => id !== doc.id) : [...current, doc.id]))}
          />
          <AppText style={styles.metaLabel}>أو ارفع ملفات جديدة</AppText>
          <NewUploadsPanel uploads={uploads} disabled={sending} maxFiles={remaining} />
        </>
      )}
      <ErrorNote message={error} />
      <View style={styles.row}>
        <PillButton label={sending ? 'جارٍ الإرسال…' : submitLabel} icon="send" loading={sending} disabled={uploads.uploading} onPress={() => void submit()} />
      </View>
      {onCancel && (
        <View style={styles.row}>
          <OutlinePill label="إلغاء" icon="close" disabled={sending} onPress={onCancel} />
        </View>
      )}
    </View>
  );
}

const AUTHOR = { customer: 'أنت', dqa: 'فريق دقة' } as const;
const KIND_LABEL: Partial<Record<ReviewMessage['kind'], string>> = {
  info_request: 'طلب استكمال مستندات أو بيانات',
  review_summary: 'ملخص المراجعة',
  customer_reply: 'ردك على طلب الاستكمال',
};

type MessagesSectionProps = { detail: ReviewRequestDetail; onDetail: OnDetail; onNotice: Notify; onAddDocuments: () => void };

export function MessagesSection({ detail, onDetail, onNotice, onAddDocuments }: MessagesSectionProps) {
  const { request, messages, documents } = detail;
  const names = new Map(documents.map((doc) => [doc.id, doc.name]));
  const answering = request.status === 'info_required';
  return (
    <SectionCard title="الرسائل وطلبات الاستكمال" icon="mail" highlight={answering}>
      {messages.length ? (
        messages.map((message) => {
          const infoRequest = message.kind === 'info_request';
          const { destination } = message;
          // "Upload documents to this request": that section is on this very screen.
          const here = destination?.screen === 'review-request' && destination.params.id === request.id;
          return (
            <View key={message.id} style={[styles.message, message.author === 'customer' ? styles.messageMine : styles.messageDqa, infoRequest && styles.messageInfo]}>
              <View style={styles.messageHead}>
                <AppText {...SINGLE_LINE_LABEL} style={styles.messageAuthor}>
                  {AUTHOR[message.author]}
                </AppText>
                <AppText {...SINGLE_LINE_LABEL} style={styles.meta}>
                  {formatDateTime(message.createdAt)}
                </AppText>
              </View>
              {!!KIND_LABEL[message.kind] && (
                <View style={styles.kindRow}>
                  {infoRequest && <Icon name="notification_important" size={14} color="accentStrong" />}
                  <AppText style={[styles.kind, infoRequest && styles.kindInfo]}>{KIND_LABEL[message.kind]}</AppText>
                </View>
              )}
              <AppText style={styles.body}>{message.body}</AppText>
              {message.documentIds.length > 0 && (
                <AppText style={styles.meta}>{`المستندات: ${message.documentIds.map((id) => names.get(id) ?? 'مستند').join('، ')}`}</AppText>
              )}
              <AppointmentCard appointment={message.appointment} />
              <DestinationButton destination={destination} onPress={here ? onAddDocuments : undefined} />
            </View>
          );
        })
      ) : (
        <AppText style={styles.empty}>لا توجد رسائل بعد.</AppText>
      )}
      {request.actions.canReply && (
        <AttachForm
          title={answering ? 'الرد على طلب الاستكمال' : 'إرسال رسالة لفريق دقة'}
          hint={answering ? 'أرسل المطلوب (رسالة و/أو مستندات)، وسيعود طلبك إلى فريق دقة لاستكمال المراجعة.' : undefined}
          excludeIds={documents.map((doc) => doc.id)}
          submitLabel={answering ? 'إرسال الرد' : 'إرسال'}
          withMessage
          allowDocuments={request.actions.canAddDocuments}
          onSubmit={async (input) => {
            onDetail(await reviewsApi.sendMessage(request.id, { ...(input.body && { body: input.body }), ...(input.documents.length && { documents: input.documents }) }));
            onNotice(answering ? 'تم إرسال ردك إلى فريق دقة' : 'تم إرسال رسالتك');
          }}
        />
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------- answers

/** The questions the request came from and the chosen answers, with what each answer said. */
export function AnswersSection({ answers }: { answers: RequestAnswer[] }) {
  if (!answers.length) return null;
  return (
    <SectionCard title="إجاباتك على أسئلة الخدمة" icon="checklist">
      {answers.map((item, index) => (
        <AnswerRow key={index} item={item} />
      ))}
    </SectionCard>
  );
}

function AnswerRow({ item }: { item: RequestAnswer }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.answer}>
      <AppText style={styles.metaBody}>{item.question}</AppText>
      <View style={styles.bullet}>
        <Icon name="check_circle" size={18} color="fieldIcon" />
        <AppText style={[styles.answerText, styles.flex]}>{item.answer}</AppText>
      </View>
      {!!item.price && Number(item.price.amount) > 0 && (
        <View style={styles.answerPrice} accessible accessibilityLabel={`سعر الاختيار عند الطلب ${priceText(item.price)}`}>
          <AppText style={styles.answerPriceText}>{`سعر الاختيار عند الطلب: ${priceText(item.price)}`}</AppText>
          {!!item.price.label && <AppText style={styles.answerPriceLabel}>{item.price.label}</AppText>}
        </View>
      )}
      {item.blocks.length > 0 && (
        <Pressable onPress={() => setOpen((value) => !value)} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [pressed && styles.pressed]}>
          <AppText style={styles.answerMore}>{open ? 'إخفاء التفاصيل' : 'تفاصيل هذه الإجابة'}</AppText>
        </Pressable>
      )}
      {open && <MessageBlocks blocks={item.blocks} />}
    </View>
  );
}

// ---------------------------------------------------------------- timeline

export function TimelineSection({ timeline }: { timeline: ReviewTimelineEvent[] }) {
  if (!timeline.length) return null;
  return (
    <SectionCard title="سجل الطلب" icon="schedule">
      {timeline.map((event, index) => {
        const last = index === timeline.length - 1;
        return (
          <View key={event.id} style={styles.event}>
            <View style={styles.eventRail}>
              <View style={[styles.eventDot, last && styles.eventDotLast]} />
              {!last && <View style={styles.eventLine} />}
            </View>
            <View style={[styles.flex, styles.eventBody]}>
              <AppText style={styles.eventText}>{timelineText(event)}</AppText>
              <AppText style={styles.meta}>{`${event.actor === 'customer' ? 'أنت' : 'فريق دقة'} · ${formatDateTime(event.at)}`}</AppText>
            </View>
          </View>
        );
      })}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row' },
  pressed: { opacity: 0.75 },
  danger: { color: colors.danger },
  empty: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  meta: { fontFamily: fontFamily.arabic[400], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  metaBody: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 19, color: colors.textSecondary },
  metaLabel: { fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 19, color: colors.textLabel, marginTop: 2 },
  body: { fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary, writingDirection: 'auto' },

  fileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: 4 },
  fileIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.peach },
  fileName: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary, writingDirection: 'auto' },
  iconAction: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.chipMuted },

  offer: { gap: 4, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  offerOpen: { borderColor: palette.orange400 },
  offerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  offerVersion: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  amount: { fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30, color: palette.navy700 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, maxWidth: 190 },
  pillGood: { backgroundColor: '#E6F4EC' },
  pillAction: { backgroundColor: DOCS.peach },
  pillMuted: { backgroundColor: DOCS.chipMuted },
  pillText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 18, color: colors.textPrimary },
  decide: { gap: spacing.xs, marginTop: spacing.xs },

  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(8, 26, 51, 0.45)' },
  dialog: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.background },
  dialogTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: colors.textPrimary },
  dialogActions: { gap: spacing.xs, marginTop: spacing.xs },

  attach: { gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: DOCS.cardBorder },
  attachTitle: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 21, color: colors.textPrimary },

  message: { gap: 4, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  messageMine: { borderColor: DOCS.cardBorder, backgroundColor: DOCS.page },
  messageDqa: { borderColor: DOCS.sky, backgroundColor: colors.background },
  messageInfo: { borderColor: '#F8CDB4', backgroundColor: '#FFF6F1' },
  messageHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  messageAuthor: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 20, color: colors.textPrimary },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kind: { fontFamily: fontFamily.arabic[600], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  kindInfo: { color: colors.accentStrong, fontFamily: fontFamily.arabic[700] },

  answer: { gap: 4, paddingBottom: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DOCS.cardBorder },
  answerText: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  answerPrice: { alignSelf: 'stretch', gap: 2, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.md, borderWidth: 1, borderColor: '#FBD9BD', backgroundColor: '#FFF4EA' },
  answerPriceText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 21, color: palette.orange700 },
  answerPriceLabel: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  answerMore: { fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 20, color: colors.accentStrong },

  event: { flexDirection: 'row', gap: spacing.sm },
  eventRail: { width: 14, alignItems: 'center' },
  eventDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6, backgroundColor: palette.slate400 },
  eventDotLast: { backgroundColor: palette.orange500 },
  eventLine: { flex: 1, width: 2, marginTop: 2, backgroundColor: DOCS.cardBorder },
  eventBody: { paddingBottom: spacing.sm },
  eventText: { fontFamily: fontFamily.arabic[600], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
});

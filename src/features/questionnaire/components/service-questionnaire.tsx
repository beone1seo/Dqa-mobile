import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getQuestionnairePrice, getServiceQuestionnaire, type IndicativePrice as Price, type QuestionnaireAnswer, type ServiceOption, type ServiceQuestion, type ServiceQuestionnaireData } from '@/api/catalog';
import type { ReviewRequestSummary } from '@/api/reviews';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { AnswerPrice, IndicativePrice, priceText } from '@/components/ui/indicative-price';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { errorMessage } from '@/features/documents/use-documents';
import { CatalogError } from '@/features/services/components/services-screen';
import { servicesNav } from '@/features/services/navigation';
import { toIconName } from '@/features/services/service-catalog';

import { clearDraft, readDraft, saveDraft, type QuestionnaireDraft } from '../draft';
import { answerPrice, answered, longestPath, messagesOf, nextQuestionId, pricedAnswers, questionOf, validPath } from '../flow';
import { QST } from '../styles';
import { BookingDialog } from './booking-dialog';
import { MessageBlocks } from './message-blocks';
import { ChoiceCard, FlowButton, Progress } from './questionnaire-parts';

type Walk = { answers: QuestionnaireAnswer[]; index: number; done: boolean };

/** Where a saved (or restarted) visit continues; an introduction without questions is its own last step. */
function startOf(flow: ServiceQuestionnaireData, draft: QuestionnaireDraft | null): Walk {
  if (!flow.questions.length) return { answers: [], index: 0, done: true };
  const answers = validPath(flow, draft?.answers ?? []);
  const complete = answers.length > 0 && nextQuestionId(flow, answers) === null;
  return { answers, index: Math.min(draft?.index ?? 0, complete ? answers.length - 1 : answers.length), done: !!draft?.done && complete };
}

type Props = {
  serviceId: string;
  /** Called on every step; `first` while nothing was passed yet (the service's header is shown). */
  onStep: (first: boolean) => void;
};

type LoadState = { status: 'loading' | 'ready' | 'error'; flow: ServiceQuestionnaireData | null; error: string | null };
const LOADING: LoadState = { status: 'loading', flow: null, error: null };

/**
 * Guided questions of a service (design: mobile screens 18-21): one question at a time, the message
 * of the chosen answer under it, then that answer's next question, until the result and its booking
 * button. Everything shown comes from the Dashboard (GET /api/services/<id>/questionnaire).
 */
export function ServiceQuestionnaire({ serviceId, ...props }: Props) {
  const [state, setState] = useState<LoadState>(LOADING);

  const load = useCallback(
    () =>
      getServiceQuestionnaire(serviceId).then(
        (flow) => setState({ status: 'ready', flow, error: null }),
        (error: unknown) => setState({ status: 'error', flow: null, error: errorMessage(error, 'تعذر تحميل الأسئلة، حاول مرة أخرى') }),
      ),
    [serviceId],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const reload = () => {
    setState(LOADING);
    void load();
  };

  if (state.status === 'loading') return <QuestionnaireSkeleton />;
  if (!state.flow) return <CatalogError message={state.error} onRetry={reload} />;
  if (!state.flow.available) {
    return (
      <View style={styles.card}>
        <AppText style={styles.hint}>أسئلة هذه الخدمة غير متاحة حالياً، يمكنك التواصل معنا مباشرة.</AppText>
        <View style={styles.row}>
          <FlowButton label="تواصل مع مكتب دقة" icon="headset_mic" onPress={() => servicesNav.contactOffice({ serviceId })} />
        </View>
      </View>
    );
  }
  return <WalkThrough flow={state.flow} onChanged={reload} {...props} />;
}

function WalkThrough({ flow, onStep, onChanged }: Omit<Props, 'serviceId'> & { flow: ServiceQuestionnaireData; onChanged: () => void }) {
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const serviceId = flow.service.id;
  const [initial] = useState(() => readDraft(serviceId));
  const [walk, setWalk] = useState<Walk>(() => startOf(flow, initial));
  const [booking, setBooking] = useState(false);
  const [created, setCreated] = useState<ReviewRequestSummary | null>(null);
  const { answers, index, done } = walk;

  useEffect(() => {
    if (created || !answers.length) clearDraft(serviceId);
    else saveDraft(serviceId, { answers, index, done });
  }, [serviceId, answers, index, done, created]);

  const first = !created && index === 0 && (!done || !flow.questions.length);
  useEffect(() => {
    onStep(first);
  }, [onStep, first, index, done]);

  // The questions are shown to signed-in users only (service-node-screen), so booking opens the popup directly.
  const book = () => setBooking(true);

  let step: ReactNode;
  if (created) {
    step = (
      <Created
        request={created}
        onAgain={() => {
          setCreated(null);
          setWalk(startOf(flow, null));
        }}
      />
    );
  } else if (done) {
    step = <Result flow={flow} answers={answers} onBack={flow.questions.length ? () => setWalk({ ...walk, done: false }) : null} onBook={book} />;
  } else {
    const question = questionOf(flow, index < answers.length ? answers[index]!.questionId : nextQuestionId(flow, answers));
    if (!question) return null;
    const before = answers.slice(0, index);
    const chosen = question.options.find((option) => option.id === answers[index]?.optionId) ?? null;
    const following = chosen ? nextQuestionId(flow, [...before, { questionId: question.id, optionId: chosen.id }]) : null;
    const action = chosen?.action;
    step = (
      <Question
        question={question}
        number={index + 1}
        progress={(index + (chosen ? 1 : 0)) / (index + (chosen ? 1 + longestPath(flow, following) : longestPath(flow, question.id)))}
        chosen={chosen}
        onChoose={(option) => {
          // Another answer opens another path: what was answered after it no longer applies.
          if (option.id !== chosen?.id) setWalk({ answers: [...before, { questionId: question.id, optionId: option.id }], index, done: false });
        }}
        onBack={index > 0 ? () => setWalk({ ...walk, index: index - 1 }) : null}
        onNext={() => {
          if (action?.type === 'service') servicesNav.openPath(action.path);
          else setWalk(following ? { answers, index: index + 1, done: false } : { ...walk, done: true });
        }}
        nextLabel={action?.type === 'service' ? 'متابعة إلى الخدمة' : following || !chosen ? 'التالي' : 'عرض النتيجة'}
      />
    );
  }

  return (
    <View style={styles.root}>
      {first && !done && <MessageBlocks blocks={flow.intro} />}
      {step}
      <BookingDialog
        visible={booking && signedIn}
        flow={flow}
        answers={answers}
        onClose={() => setBooking(false)}
        onCreated={(request) => {
          setBooking(false);
          setCreated(request);
        }}
        onChanged={() => {
          setBooking(false);
          onChanged();
        }}
      />
    </View>
  );
}

type QuestionProps = {
  question: ServiceQuestion;
  number: number;
  progress: number;
  chosen: ServiceOption | null;
  onChoose: (option: ServiceOption) => void;
  onBack: (() => void) | null;
  onNext: () => void;
  nextLabel: string;
};

function Question({ question, number, progress, chosen, onChoose, onBack, onNext, nextLabel }: QuestionProps) {
  return (
    <View style={styles.card}>
      <Progress stage={question.stage} count={`السؤال ${number}`} value={progress} />
      <View style={styles.head}>
        <AppText style={styles.title} accessibilityRole="header">
          {question.text}
        </AppText>
        {!!question.hint && <AppText style={styles.hint}>{question.hint}</AppText>}
      </View>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={question.text}>
        {question.options.map((option) => (
          <ChoiceCard
            key={option.id}
            icon={toIconName(option.icon)}
            label={option.label}
            description={option.description}
            selected={option.id === chosen?.id}
            onPress={() => onChoose(option)}
            footer={option.id === chosen?.id ? <AnswerPrice price={answerPrice(option)} /> : undefined}
          />
        ))}
      </View>
      <MessageBlocks blocks={chosen?.blocks ?? []} live />
      <View style={styles.row}>
        {onBack && <FlowButton outline label="السابق" onPress={onBack} />}
        <FlowButton label={nextLabel} disabled={!chosen} onPress={onNext} />
      </View>
    </View>
  );
}

/**
 * "السعر الاسترشادي" for these answers, decided by the backend from the Dashboard's rules (same
 * endpoint as the website). No price, an error or a hidden price list item: nothing is shown.
 */
function ResultPrice({ serviceId, answers }: { serviceId: string; answers: readonly QuestionnaireAnswer[] }) {
  const key = JSON.stringify(answers);
  const [state, setState] = useState<{ key: string | null; price: Price | null }>({ key: null, price: null });
  useEffect(() => {
    let active = true;
    getQuestionnairePrice(serviceId, JSON.parse(key) as QuestionnaireAnswer[])
      .then(({ price }) => active && setState({ key, price }))
      .catch(() => active && setState({ key, price: null }));
    return () => {
      active = false;
    };
  }, [serviceId, key]);
  return state.key === key ? <IndicativePrice price={state.price} variant="panel" showLabel /> : null;
}

/** Prices of the chosen answers (one line each, never a total); nothing when no answer has a price. */
function AnswerPrices({ flow, answers }: { flow: ServiceQuestionnaireData; answers: readonly QuestionnaireAnswer[] }) {
  const items = pricedAnswers(flow, answers);
  if (!items.length) return null;
  return (
    <View style={styles.prices}>
      <View style={styles.pricesHead}>
        <Icon name="sell" size={18} color="accentStrong" />
        <AppText style={[styles.answersTitle, styles.flex]} accessibilityRole="header">
          أسعار اختياراتك
        </AppText>
      </View>
      {items.map(({ question, option, price }, index) => (
        <View key={question.id} style={[styles.priceRow, index > 0 && styles.priceRowDivider]} accessible accessibilityLabel={`${option.label}: ${priceText(price)}`}>
          <AppText style={styles.answerQuestion}>{question.text}</AppText>
          <AppText style={styles.answer}>{option.label}</AppText>
          <AppText style={styles.priceValue}>{priceText(price)}</AppText>
          {!!price.label && <AppText style={styles.answerQuestion}>{price.label}</AppText>}
        </View>
      ))}
      <AppText style={styles.priceNote}>سعر كل اختيار مرتبط بالإجابة نفسها، وليس السعر الإجمالي للخدمة. قد يختلف السعر النهائي حسب تفاصيل حالتك.</AppText>
    </View>
  );
}

type ResultProps = { flow: ServiceQuestionnaireData; answers: readonly QuestionnaireAnswer[]; onBack: (() => void) | null; onBook: () => void };

function Result({ flow, answers, onBack, onBook }: ResultProps) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.card}>
      <View style={styles.resultHead}>
        <View style={styles.resultIcon}>
          <Icon name="verified" size={24} color="accentStrong" />
        </View>
        <AppText style={[styles.title, styles.flex]} accessibilityRole="header">
          {flow.result.title}
        </AppText>
      </View>
      <View style={styles.service}>
        <AppText style={styles.serviceName}>{flow.service.title}</AppText>
        <AppText style={styles.serviceText}>{flow.result.text}</AppText>
      </View>
      {!!flow.hasIndicativePrice && answers.length > 0 && <ResultPrice serviceId={flow.service.id} answers={answers} />}
      <AnswerPrices flow={flow} answers={answers} />
      {answers.length > 0 && (
        <View style={styles.answers}>
          <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.answersHead, pressed && styles.pressed]}>
            <Icon name="checklist" size={20} color="primaryStrong" />
            <AppText style={[styles.answersTitle, styles.flex]}>إجاباتك</AppText>
            <View style={open && styles.flipped}>
              <Icon name="expand_more" size={20} color="textSecondary" />
            </View>
          </Pressable>
          {open &&
            answered(flow, answers).map(({ question, option }) => (
              <View key={question.id}>
                <AppText style={styles.answerQuestion}>{question.text}</AppText>
                <AppText style={styles.answer}>{option.label}</AppText>
                {!!answerPrice(option) && <AppText style={styles.answerPrice}>{priceText(answerPrice(option)!)}</AppText>}
              </View>
            ))}
        </View>
      )}
      <MessageBlocks blocks={answers.length ? messagesOf(flow, answers) : flow.intro} />
      <View style={styles.row}>
        <FlowButton label={flow.actionLabel} icon="event_available" onPress={onBook} />
      </View>
      {onBack && (
        <View style={styles.row}>
          <FlowButton outline label="العودة للأسئلة" onPress={onBack} />
        </View>
      )}
    </View>
  );
}

function Created({ request, onAgain }: { request: ReviewRequestSummary; onAgain: () => void }) {
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.createdIcon}>
        <Icon name="check_circle" size={40} color="success" />
      </View>
      <AppText style={[styles.title, styles.centered]} accessibilityRole="header">
        تم تسجيل طلبك بنجاح، فريق دقة هيتواصل معاك.
      </AppText>
      <AppText style={[styles.hint, styles.centered]}>{`رقم الطلب: ⁦${request.number}⁩\nتقدر تتابع حالته وردود الفريق من «طلباتي».`}</AppText>
      <View style={styles.row}>
        <FlowButton label="عرض الطلب" icon="assignment" onPress={() => router.push({ pathname: '/reviews/[id]', params: { id: request.id } })} />
      </View>
      <View style={styles.row}>
        <FlowButton outline label="بدء الأسئلة من جديد" onPress={onAgain} />
      </View>
    </View>
  );
}

function QuestionnaireSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الأسئلة" style={styles.card}>
      <Skeleton height={8} radius={4} />
      <SkeletonText lineHeight={30} width="75%" />
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} height={72} radius={radius.lg} />
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  root: { gap: spacing.md },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: QST.border,
    backgroundColor: colors.background,
    boxShadow: '0 4px 12px rgba(8, 26, 51, 0.06)',
  },
  head: { gap: 4 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 18, lineHeight: 30, color: palette.navy700 },
  hint: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 22, color: colors.textSecondary },
  centered: { alignSelf: 'stretch', textAlign: 'center' },
  options: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },

  resultHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: QST.orangeTint },
  service: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: palette.navy700 },
  serviceName: { fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 28, color: palette.orange400 },
  serviceText: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 22, color: palette.blue100 },
  answers: { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: QST.border },
  answersHead: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  answersTitle: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: palette.navy700 },
  flipped: { transform: [{ rotate: '180deg' }] },
  answerQuestion: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },
  answer: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 22, color: palette.navy700 },
  answerPrice: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 20, color: palette.orange700 },
  prices: { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: '#FBD9BD', backgroundColor: '#FFFAF5' },
  pricesHead: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  priceRow: { alignSelf: 'stretch', gap: 2 },
  priceRowDivider: { paddingTop: spacing.sm, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: '#FBD9BD' },
  priceValue: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 24, color: palette.orange700 },
  priceNote: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 20, color: colors.textSecondary },
  createdIcon: { alignSelf: 'center', width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECFDF5' },
});

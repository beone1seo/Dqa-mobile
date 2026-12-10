import { useCallback, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { spacing } from '@/design-system';
import { useHealthCheckFlow } from '@/features/services/catalog-store';
import { HealthCheckEmergencyCard } from '@/features/services/components/health-check-emergency-card';
import { HealthCheckIntro } from '@/features/services/components/health-check-intro';
import { HealthCheckOption } from '@/features/services/components/health-check-option';
import { HealthCheckProgress } from '@/features/services/components/health-check-progress';
import { CatalogEmpty, CatalogError, CatalogLoading, ServicesScreen } from '@/features/services/components/services-screen';
import { servicesNav } from '@/features/services/navigation';
import type { HealthCheckEmergencyAction, HealthCheckFlow, HealthCheckOptionData } from '@/features/services/service-catalog';

/** Longest chain of questions still ahead of `questionId` (cycle-safe), for the progress bar. */
function remainingDepth(flow: HealthCheckFlow, questionId: string, seen: ReadonlySet<string> = new Set()): number {
  const question = flow.questions.find((q) => q.id === questionId);
  if (!question || seen.has(questionId)) return 0;
  const nextSeen = new Set(seen).add(questionId);
  let deepest = 0;
  for (const option of question.options) {
    if (option.action.type === 'question') deepest = Math.max(deepest, 1 + remainingDepth(flow, option.action.questionId, nextSeen));
  }
  return deepest;
}

function runEmergencyAction(action: HealthCheckEmergencyAction) {
  const open = (url: string) => void Linking.openURL(url).catch(() => servicesNav.contactOffice());
  switch (action.type) {
    case 'phone':
      return open(`tel:${action.value}`);
    case 'whatsapp':
      return open(`https://wa.me/${action.value.replace(/\D/g, '')}`);
    case 'url':
      return open(action.value);
    case 'service':
      return servicesNav.openPath(action.path);
    default:
      return servicesNav.contactOffice();
  }
}

/**
 * Quick health check (references 14 and 16), driven by the backend flow managed in the Admin
 * Dashboard. Each answer either opens a service / sub-service (any depth), moves to another
 * question (conditional flow, with back), or shows the emergency card (reference 16) whose
 * button runs the configured action.
 */
export default function HealthCheckScreen() {
  const flow = useHealthCheckFlow();
  const data = flow.data;

  // Questions answered so far (ids) and the answer chosen on the current question.
  const [history, setHistory] = useState<{ questionId: string; optionId: string }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);

  const currentId = useMemo(() => {
    if (!data?.available) return null;
    const last = history[history.length - 1];
    if (!last) return data.startQuestionId;
    const option = data.questions.find((q) => q.id === last.questionId)?.options.find((o) => o.id === last.optionId);
    return option?.action.type === 'question' ? option.action.questionId : data.startQuestionId;
  }, [data, history]);
  const question = data?.questions.find((q) => q.id === currentId) ?? null;

  const select = useCallback(
    (answer: HealthCheckOptionData) => {
      if (!question) return;
      const { action } = answer;
      if (action.type === 'question') {
        setHistory((h) => [...h, { questionId: question.id, optionId: answer.id }]);
        setSelectedId(null);
        setEmergency(false);
        return;
      }
      setSelectedId(answer.id);
      setEmergency(action.type === 'emergency');
      if (action.type === 'service') servicesNav.openPath(action.path);
    },
    [question],
  );

  const back = useCallback(() => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory(history.slice(0, -1));
    setSelectedId(previous.optionId);
    setEmergency(false);
  }, [history]);

  if (!data) {
    return (
      <ServicesScreen title="الفحص الصحي السريع">
        {flow.status === 'error' ? <CatalogError message={flow.error} onRetry={flow.retry} /> : <CatalogLoading label="جارٍ تحميل الفحص…" layout="detail" />}
      </ServicesScreen>
    );
  }

  if (!data.available || !question) {
    return (
      <ServicesScreen title={data.title || 'الفحص الصحي السريع'}>
        <CatalogEmpty title="الفحص الصحي السريع غير متاح حالياً" text="يمكنك تصفح خدمات دقة أو التواصل مع المكتب مباشرة." />
        <Button label="تصفح جميع الخدمات" variant="secondary" onPress={servicesNav.openAll} />
      </ServicesScreen>
    );
  }

  const stepNumber = history.length + 1;
  const ahead = remainingDepth(data, question.id);
  const progress = emergency ? 1 : stepNumber / (stepNumber + ahead + 1);
  const step = emergency
    ? { label: data.emergency.stepLabel || 'حالة عاجلة', caption: data.emergency.stepCaption }
    : { label: question.stepLabel || `الخطوة ${stepNumber.toLocaleString('ar-EG')}`, caption: question.stepCaption };

  return (
    <ServicesScreen title={data.title || 'الفحص الصحي السريع'}>
      <HealthCheckProgress label={step.label} caption={step.caption} progress={progress} />
      {!emergency && history.length === 0 && <HealthCheckIntro badge={data.badge} title={data.heroTitle} text={data.heroText} />}
      <View style={styles.heading}>
        <AppText variant="tagline" accessibilityRole="header" style={styles.question}>
          {question.text}
        </AppText>
        {!!question.hint && (
          <AppText variant="caption" color="textSecondary">
            {question.hint}
          </AppText>
        )}
      </View>
      <View style={styles.options} accessibilityRole="radiogroup">
        {question.options.map((answer) => (
          <HealthCheckOption
            key={answer.id}
            answer={answer}
            state={selectedId === null ? 'idle' : answer.id === selectedId ? 'selected' : 'dimmed'}
            onSelect={select}
          />
        ))}
      </View>
      {emergency && (
        <HealthCheckEmergencyCard
          eyebrow={data.emergency.eyebrow}
          text={data.emergency.text}
          action={data.emergency.buttonText || 'تواصل مع فريق دقة'}
          onPress={() => runEmergencyAction(data.emergency.action)}
        />
      )}
      {history.length > 0 && <Button label="السؤال السابق" variant="secondary" icon="arrow_forward" onPress={back} />}
    </ServicesScreen>
  );
}

const styles = StyleSheet.create({
  heading: { alignItems: 'flex-start', gap: 2 },
  question: { fontSize: 20, lineHeight: 30 },
  options: { gap: spacing.sm },
});

import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { spacing } from '@/design-system';
import { HealthCheckEmergencyCard } from '@/features/services/components/health-check-emergency-card';
import { HealthCheckIntro } from '@/features/services/components/health-check-intro';
import { HealthCheckOption } from '@/features/services/components/health-check-option';
import { HealthCheckProgress } from '@/features/services/components/health-check-progress';
import { ServicesScreen } from '@/features/services/components/services-screen';
import { servicesNav } from '@/features/services/navigation';
import { HEALTH_CHECK_TREE, type HealthCheckAnswer } from '@/features/services/service-catalog';

/**
 * Quick health check (references 14 and 16; document section "أولاً: أسئلة عامة").
 *  - The first two answers open their service's sub-services, the same navigation as that
 *    service's card on Home (reference 17).
 *  - "جالي إخطار" shows the emergency card in place of further questions (reference 16).
 */
export default function HealthCheckScreen() {
  const tree = HEALTH_CHECK_TREE;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = tree.answers.find((answer) => answer.id === selectedId);
  const emergency = selected?.target.kind === 'emergency';

  const select = useCallback((answer: HealthCheckAnswer) => {
    setSelectedId(answer.id);
    if (answer.target.kind === 'service') servicesNav.openService(answer.target.serviceId);
  }, []);

  const step = emergency ? tree.emergencyStep : tree.step;

  return (
    <ServicesScreen title={tree.title}>
      <HealthCheckProgress label={step.label} caption={step.caption} progress={emergency ? 1 : 1 / 3} />
      {!emergency && <HealthCheckIntro badge={tree.badge} title={tree.heroTitle} text={tree.heroText} />}
      <View style={styles.heading}>
        <AppText variant="tagline" accessibilityRole="header" style={styles.question}>
          {tree.question}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {tree.questionHint}
        </AppText>
      </View>
      <View style={styles.options} accessibilityRole="radiogroup">
        {tree.answers.map((answer) => (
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
          eyebrow={tree.emergency.eyebrow}
          text={tree.emergency.text}
          action={tree.emergency.action}
          onPress={servicesNav.contactOffice}
        />
      )}
    </ServicesScreen>
  );
}

const styles = StyleSheet.create({
  heading: { alignItems: 'flex-start', gap: 2 },
  question: { fontSize: 20, lineHeight: 30 },
  options: { gap: spacing.sm },
});

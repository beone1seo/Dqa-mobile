import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, palette, radius, spacing } from '@/design-system';

import { toIconName, type HealthCheckOptionData as HealthCheckAnswer } from '../service-catalog';

type HealthCheckOptionProps = {
  answer: HealthCheckAnswer;
  /** `selected` = the chosen answer; `dimmed` = another answer is chosen (references 14, 16). */
  state: 'idle' | 'selected' | 'dimmed';
  onSelect: (answer: HealthCheckAnswer) => void;
};

/** One answer of "إيه وضعك الحالي؟": icon on the start side, title and description, radio on the end side. */
export const HealthCheckOption = memo(function HealthCheckOption({ answer, state, onSelect }: HealthCheckOptionProps) {
  const selected = state === 'selected';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={answer.label}
      accessibilityHint={answer.description || undefined}
      accessibilityState={{ checked: selected }}
      onPress={() => onSelect(answer)}
      style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && !selected && styles.pressed]}>
      <View style={[styles.iconWrap, selected && styles.iconWrapSelected, state === 'dimmed' && styles.dimmed]}>
        <Icon name={toIconName(answer.icon)} size={19} color={selected ? 'onAccent' : 'accent'} />
      </View>
      <View style={[styles.copy, state === 'dimmed' && styles.dimmed]}>
        <AppText variant="captionStrong" style={styles.title}>
          {answer.label}
        </AppText>
        {!!answer.description && (
          <AppText variant="caption" color="textSecondary" style={styles.text}>
            {answer.description}
          </AppText>
        )}
      </View>
      {selected ? (
        <Icon name="check_circle" size={20} color="accent" />
      ) : (
        <Icon name="radio_button_unchecked" size={20} color="placeholder" />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  cardSelected: { borderColor: palette.orange400, backgroundColor: '#FFF5EC' },
  pressed: { backgroundColor: colors.surfaceMuted },
  iconWrap: {
    alignSelf: 'flex-start',
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(240, 90, 34, 0.1)',
  },
  iconWrapSelected: { backgroundColor: palette.orange400 },
  copy: { flex: 1, alignItems: 'flex-start', gap: 2 },
  dimmed: { opacity: 0.6 },
  title: { fontSize: 13.5, lineHeight: 21 },
  text: { lineHeight: 19 },
});

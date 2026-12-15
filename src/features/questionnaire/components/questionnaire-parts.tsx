import { memo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';

import { QST } from '../styles';

type FlowButtonProps = { label: string; icon?: IconName; onPress: () => void; outline?: boolean; disabled?: boolean; loading?: boolean };

/** Orange (or outlined) button of the questionnaire; long configured labels wrap to two lines. */
export function FlowButton({ label, icon, onPress, outline = false, disabled = false, loading = false }: FlowButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.button, outline && styles.outline, pressed && styles.pressed, disabled && !loading && styles.disabled]}>
      {loading ? <ActivityIndicator color={palette.navy700} /> : icon ? <Icon name={icon} size={20} color="primaryStrong" direction="ltr" /> : null}
      <AppText style={styles.buttonText} numberOfLines={2}>
        {label}
      </AppText>
    </Pressable>
  );
}

type ChoiceCardProps = { icon: IconName; label: string; description?: string; selected: boolean; disabled?: boolean; onPress: () => void; footer?: ReactNode };

/** One choice: icon square, label with an optional description, radio mark. */
export const ChoiceCard = memo(function ChoiceCard({ icon, label, description, selected, disabled, onPress, footer }: ChoiceCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && styles.pressed]}>
      <View style={[styles.choiceIcon, selected && styles.choiceIconSelected]}>
        <Icon name={icon} size={22} color="primaryStrong" />
      </View>
      <View style={styles.choiceCopy}>
        <AppText style={styles.choiceLabel}>{label}</AppText>
        {!!description && <AppText style={styles.choiceText}>{description}</AppText>}
        {footer}
      </View>
      <Icon name={selected ? 'check_circle' : 'radio_button_unchecked'} size={22} color={selected ? 'fieldIcon' : 'placeholder'} />
    </Pressable>
  );
});

export function Progress({ stage, count, value }: { stage: string; count: string; value: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View style={styles.progress}>
      <View style={styles.progressRow}>
        <AppText style={styles.stage}>{stage || count}</AppText>
        {!!stage && (
          <AppText {...SINGLE_LINE_LABEL} style={styles.count}>
            {count}
          </AppText>
        )}
      </View>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="التقدم في الأسئلة" accessibilityValue={{ min: 0, max: 100, now: percent }}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  button: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: palette.orange400,
  },
  outline: { backgroundColor: colors.background, borderWidth: 1, borderColor: QST.border },
  buttonText: { flexShrink: 1, textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: palette.navy700 },

  choice: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: QST.border,
    backgroundColor: colors.background,
  },
  choiceSelected: { borderColor: palette.orange400, backgroundColor: QST.orangeSoft },
  choiceIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: QST.gray },
  choiceIconSelected: { backgroundColor: palette.orange400 },
  choiceCopy: { flex: 1, gap: 2 },
  choiceLabel: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 23, color: palette.navy700 },
  choiceText: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },

  progress: { gap: spacing.xs },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stage: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 21, color: palette.orange700 },
  count: { fontFamily: fontFamily.arabic[600], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  track: { height: 8, borderRadius: 4, flexDirection: 'row', overflow: 'hidden', backgroundColor: '#E6EBF3' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: palette.orange400 },
});

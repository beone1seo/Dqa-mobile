import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors } from '@/design-system';

import { PASSWORD_RULES, passwordStrength, type PasswordStrength } from '../validation';

const LEVELS: { id: Exclude<PasswordStrength, 'empty'>; label: string }[] = [
  { id: 'weak', label: 'ضعيفة' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'strong', label: 'قوية' },
];
const FILLED_BARS: Record<PasswordStrength, number> = { empty: 0, weak: 1, medium: 2, strong: 3 };

/** Password strength card shown under new-password fields (design reference 5). */
export const PasswordStrengthMeter = memo(function PasswordStrengthMeter({ password }: { password: string }) {
  const strength = passwordStrength(password);
  const filled = FILLED_BARS[strength];

  return (
    <View style={styles.card} accessibilityLabel={`قوة كلمة المرور: ${LEVELS.find((l) => l.id === strength)?.label ?? 'غير محددة'}`}>
      <View style={styles.header}>
        <AppText variant="captionStrong" color="textLabel">
          قوة كلمة المرور
        </AppText>
        <View style={styles.levels}>
          {LEVELS.map((level) => (
            <AppText key={level.id} variant={level.id === strength ? 'captionStrong' : 'caption'} color={level.id === strength ? 'link' : 'textSecondary'}>
              {level.label}
            </AppText>
          ))}
        </View>
      </View>
      <View style={styles.bars}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i < filled ? colors.strengthOn : colors.strengthOff }]} />
        ))}
      </View>
      <View style={styles.rules}>
        {PASSWORD_RULES.map((rule) => {
          const met = !!password && rule.test(password);
          return (
            <View key={rule.id} style={styles.rule}>
              <Icon name={met ? 'check_circle' : 'radio_button_unchecked'} size={16} color={met ? 'strengthOn' : 'placeholder'} />
              <AppText variant="caption" color="textSecondary" style={styles.ruleText}>
                {rule.label}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceMuted,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levels: {
    flexDirection: 'row',
    gap: 6,
  },
  bars: {
    flexDirection: 'row',
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  rule: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ruleText: {
    flexShrink: 1,
  },
});

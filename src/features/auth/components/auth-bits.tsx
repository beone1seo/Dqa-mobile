import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, type IconName } from '@/design-system';

/** "أو" separator between the primary form and alternative actions. */
export const OrDivider = memo(function OrDivider() {
  return (
    <View style={styles.divider} accessible={false}>
      <View style={styles.line} />
      <AppText variant="caption" color="textSecondary" numberOfLines={1} style={styles.orText}>
        أو
      </AppText>
      <View style={styles.line} />
    </View>
  );
});

/** Inline text link in the orange link color (e.g. "هل نسيت كلمة المرور؟"). */
export const InlineLink = memo(function InlineLink({ label, onPress, disabled, icon }: { label: string; onPress: () => void; disabled?: boolean; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={8} accessibilityRole="link" style={({ pressed }) => [styles.link, (pressed || disabled) && styles.dim]}>
      {icon && <Icon name={icon} size={16} color="fieldIcon" />}
      <AppText variant="label" color={disabled ? 'textSecondary' : 'link'}>
        {label}
      </AppText>
    </Pressable>
  );
});

/** "Prompt + link" footer row (e.g. "ليس لديك حساب؟ إنشاء حساب جديد"). */
export const FooterPrompt = memo(function FooterPrompt({ prompt, action, onPress }: { prompt: string; action: string; onPress: () => void }) {
  return (
    <View style={styles.footer}>
      <AppText variant="label" color="textSecondary">
        {prompt}
      </AppText>
      <InlineLink label={action} onPress={onPress} />
    </View>
  );
});

/** Form-level error/info message (network errors, rate limits, ...). */
export const FormAlert = memo(function FormAlert({ message, tone = 'error' }: { message?: string | null; tone?: 'error' | 'info' }) {
  if (!message) return null;
  return (
    <View style={[styles.alert, tone === 'error' ? styles.alertError : styles.alertInfo]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Icon name={tone === 'error' ? 'error' : 'info'} size={18} color={tone === 'error' ? 'danger' : 'textSecondary'} />
      <AppText variant="caption" color={tone === 'error' ? 'danger' : 'textSecondary'} style={styles.alertText}>
        {message}
      </AppText>
    </View>
  );
});

/** Single-choice chips; pressing the selected chip clears the choice (the question is optional). */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  disabled?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      <AppText variant="fieldLabel" color="textLabel" style={styles.chipsLabel}>
        {label} <AppText variant="caption" color="textSecondary">(اختياري)</AppText>
      </AppText>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              disabled={disabled}
              onPress={() => onChange(selected ? null : option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.dim]}>
              <AppText variant="caption" color={selected ? 'onPrimary' : 'textPrimary'}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.indicatorInactive,
  },
  /** Never squeezed by the flexible lines (it was drawn as a clipped "أ" above the line). */
  orText: {
    flexShrink: 0,
    paddingHorizontal: 2,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dim: {
    opacity: 0.6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  alertError: {
    backgroundColor: '#FDECEA',
  },
  alertInfo: {
    backgroundColor: colors.surfaceMuted,
  },
  alertText: {
    flex: 1,
  },
  chipsLabel: {
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
  },
  chipSelected: {
    backgroundColor: colors.primaryStrong,
    borderColor: colors.primaryStrong,
  },
});

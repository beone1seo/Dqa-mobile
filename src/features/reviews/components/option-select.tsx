import { useState } from 'react';
import { useController, type FieldValues } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FormBinding } from '@/components/form/form-inputs';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';
import { DOCS } from '@/features/documents/components/document-parts';

type Option<T extends string> = { value: T; label: string; icon?: IconName };

type OptionSelectProps<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  placeholder?: string;
  /** Shows "(اختياري)" and a "بدون اختيار" option. */
  optional?: boolean;
  error?: string | null;
  disabled?: boolean;
  onBlur?: () => void;
};

/**
 * Drop-down select in the style of the documents "التصنيف" field: muted field that opens its
 * options below it; the border follows the input standard (error red > open orange > normal).
 */
export function OptionSelect<T extends string>({ label, options, value, onChange, placeholder = 'اختر', optional = false, error, disabled, onBlur }: OptionSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  const choose = (next: T | null) => {
    onChange(next);
    setOpen(false);
    onBlur?.();
  };
  return (
    <View>
      <AppText variant="fieldLabel" color="textLabel" style={styles.label}>
        {label}
        {optional && (
          <AppText variant="caption" color="textSecondary">
            {' (اختياري)'}
          </AppText>
        )}
      </AppText>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        accessibilityState={{ expanded: open, disabled }}
        style={[styles.select, { borderColor: error ? colors.danger : open ? colors.fieldBorderFocus : colors.fieldBorder }, disabled && styles.disabled]}>
        <AppText numberOfLines={2} style={[styles.selectText, !current && styles.placeholder]}>
          {current?.label ?? placeholder}
        </AppText>
        <Icon name="expand_more" size={20} color="textSecondary" />
      </Pressable>
      {open && (
        <View style={styles.options} accessibilityRole="radiogroup">
          {optional && value !== null && (
            <Pressable onPress={() => choose(null)} accessibilityRole="radio" accessibilityState={{ checked: false }} style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
              <AppText {...SINGLE_LINE_LABEL} style={[styles.optionText, styles.placeholder]}>
                بدون اختيار
              </AppText>
            </Pressable>
          )}
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => choose(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}>
                <AppText style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</AppText>
                {selected && <Icon name="check" size={18} color="fieldIcon" />}
              </Pressable>
            );
          })}
        </View>
      )}
      {!!error && (
        <AppText variant="caption" color="danger" style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

/** OptionSelect bound to a React Hook Form field (value <- field, error <- fieldState). */
export function FormOptionSelect<F extends FieldValues, T extends string>({
  control,
  name,
  onValueChange,
  disabled,
  ...props
}: FormBinding<F> & Omit<OptionSelectProps<T>, 'value' | 'onChange' | 'error' | 'onBlur'>) {
  const { field, fieldState, formState } = useController({ control, name });
  return (
    <OptionSelect<T>
      {...props}
      value={(field.value as T | null | undefined) ?? null}
      onChange={(next) => {
        field.onChange(next);
        onValueChange?.();
      }}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      disabled={disabled ?? formState.isSubmitting}
    />
  );
}

/** Large radio cards (one choice), e.g. the preferred contact method. */
export function FormRadioCards<F extends FieldValues, T extends string>({
  control,
  name,
  options,
  label,
  disabled,
}: FormBinding<F> & { options: readonly Option<T>[]; label: string; disabled?: boolean }) {
  const { field, fieldState, formState } = useController({ control, name });
  const inactive = disabled ?? formState.isSubmitting;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.cards}>
      {options.map((option) => {
        const selected = field.value === option.value;
        return (
          <Pressable
            key={option.value}
            disabled={inactive}
            onPress={() => {
              field.onChange(option.value);
              field.onBlur();
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: inactive }}
            style={({ pressed }) => [styles.card, selected && styles.cardSelected, fieldState.error && !selected && styles.cardError, pressed && styles.pressed]}>
            {option.icon && (
              <View style={[styles.cardIcon, selected && styles.cardIconSelected]}>
                <Icon name={option.icon} size={20} color={selected ? 'textInverse' : 'accentStrong'} />
              </View>
            )}
            <AppText style={[styles.cardText, selected && styles.optionTextSelected]}>{option.label}</AppText>
            <Icon name={selected ? 'check_circle' : 'radio_button_unchecked'} size={20} color={selected ? 'primaryStrong' : 'placeholder'} />
          </Pressable>
        );
      })}
      {!!fieldState.error?.message && (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {fieldState.error.message}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  error: { marginTop: 4 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.6 },
  placeholder: { color: colors.placeholder },

  select: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: DOCS.page,
  },
  selectText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  options: {
    marginTop: 6,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    boxShadow: '0 6px 18px rgba(8, 26, 51, 0.10)',
  },
  option: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 14, paddingVertical: 8 },
  optionSelected: { backgroundColor: DOCS.page },
  optionText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 20, color: colors.textPrimary },
  optionTextSelected: { fontFamily: fontFamily.arabic[700] },

  cards: { gap: spacing.xs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
  },
  cardSelected: { borderColor: palette.navy700, backgroundColor: DOCS.page },
  cardError: { borderColor: colors.danger },
  cardIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.peach },
  cardIconSelected: { backgroundColor: palette.navy700 },
  cardText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 21, color: colors.textPrimary },
});

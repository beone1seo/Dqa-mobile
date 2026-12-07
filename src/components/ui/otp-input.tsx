import { memo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors } from '@/design-system';
import { toAsciiDigits } from '@/utils/digits';

import { AppText } from './app-text';
import { DirectionView } from './direction-view';

export type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called when all digits are entered. */
  onComplete?: (value: string) => void;
  /** Number of digits (default 6). */
  length?: number;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  accessibilityLabel?: string;
};

/**
 * One-time-code input drawn as `length` boxes (design screen 9). Controlled: the parent owns
 * `value` (digits only). Focused box: brand orange; error: red (global input standard).
 * A single invisible TextInput captures typing,
 * pasting and OS code autofill (iOS "From Messages/Mail", Android SMS retriever); the boxes only
 * display its value. Codes read left-to-right, also in the RTL layout.
 */
export const OtpInput = memo(function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error = false,
  disabled = false,
  autoFocus = true,
  accessibilityLabel = `رمز التحقق المكون من ${length} أرقام`,
}: OtpInputProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const handleChange = (text: string) => {
    const digits = toAsciiDigits(text).replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <Pressable onPress={() => inputRef.current?.focus()} disabled={disabled} style={styles.wrapper} accessible={false}>
      <DirectionView direction="ltr" style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <View
              key={i}
              style={[
                styles.box,
                value[i] ? styles.boxFilled : null,
                active && styles.boxActive,
                error && styles.boxError,
                disabled && styles.boxDisabled,
              ]}>
              <AppText variant="otpDigit" color="textPrimary">
                {value[i] ?? ''}
              </AppText>
            </View>
          );
        })}
      </DirectionView>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={length}
        caretHidden
        autoFocus={autoFocus}
        accessibilityLabel={accessibilityLabel}
        style={styles.hiddenInput}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'stretch',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  box: {
    flex: 1,
    maxWidth: 48,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    borderColor: colors.placeholder,
  },
  boxActive: {
    borderColor: colors.fieldBorderFocus,
    borderWidth: 1.5,
  },
  boxError: {
    borderColor: colors.danger,
  },
  boxDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.011,
    color: 'transparent',
    fontSize: 1,
  },
});

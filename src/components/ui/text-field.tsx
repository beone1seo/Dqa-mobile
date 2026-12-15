import { forwardRef, memo, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontFamily, type IconName } from '@/design-system';

import { AppText } from './app-text';
import { Icon } from './icon';
import { useRevealFocusedInput } from './keyboard-aware-scroll-view';

/** Instance type of a React Native TextInput (focus(), blur(), ...). */
export type TextInputHandle = ComponentRef<typeof TextInput>;

export type TextFieldProps = Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'editable'> & {
  label?: string;
  /** Icon at the start of the field (right side in RTL), as in the approved designs. */
  icon?: IconName;
  error?: string | null;
  disabled?: boolean;
  /** Shows a small spinner inside the field. */
  loading?: boolean;
  /** Content direction of the typed value: Latin values (email, phone) are entered left-to-right. */
  valueDirection?: 'rtl' | 'ltr';
  /** Alignment of the value/placeholder. Defaults to the start of the RTL layout (right). */
  valueAlign?: 'left' | 'right';
  /** Element rendered at the end of the field (left side in RTL), e.g. the password visibility toggle. */
  endAccessory?: ReactNode;
  /** Extra content under the field (e.g. the password strength card). */
  children?: ReactNode;
  /** Multi-line field (see TextArea): starts at minLines lines (default 4), value aligned to the top. */
  multiline?: boolean;
  minLines?: number;
};

/**
 * Base input of the DQA app (design screens 5-9): label above, 44pt field, orange icon at the
 * start, inline Arabic error below. Every text-like input (text, email, password, phone, search,
 * multi-line) is drawn by this component, so the states live in one place:
 *   error (red, also while focused) > focused (brand orange) > normal (light blue); disabled is muted.
 * Inside forms use the React Hook Form bindings in components/form (FormTextField, ...).
 * See docs/inputs.md.
 */
export const TextField = memo(
  forwardRef<TextInputHandle, TextFieldProps>(function TextField(
    { label, icon, error, disabled = false, loading = false, valueDirection = 'rtl', valueAlign = 'right', endAccessory, children, multiline = false, minLines = 4, onFocus, onBlur, ...inputProps },
    ref,
  ) {
    // Focus only drives the border colour: local UI state, never form state.
    const [focused, setFocused] = useState(false);
    // Inside a KeyboardAwareScrollView (auth screens): keep this field above the keyboard.
    const revealFocused = useRevealFocusedInput();
    const borderColor = error ? colors.danger : focused ? colors.fieldBorderFocus : colors.fieldBorder;
    // Fixed minimum heights (never a percentage of an auto-height parent): '100%' of the field, whose own
    // height comes from this input, fed back on every layout pass on Android and grew the field without
    // limit (the notes box of 'إضافة مستند جديد' pushed 'حفظ المستند' off screen after a file was picked;
    // a request's reply box left its details screen blank).
    const multilineStyle = multiline ? { minHeight: 20 * minLines + 24 } : null;
    const inputMinHeight = multiline ? { minHeight: 20 * minLines } : null;

    return (
      <View style={styles.container}>
        {label && (
          <AppText variant="fieldLabel" color="textLabel" style={styles.label} nativeID={inputProps.nativeID ? `${inputProps.nativeID}-label` : undefined}>
            {label}
          </AppText>
        )}
        <View style={[styles.field, { borderColor }, multiline && styles.fieldMultiline, multilineStyle, disabled && styles.disabled]}>
          {icon && <Icon name={icon} size={18} color="fieldIcon" />}
          <TextInput
            ref={ref}
            editable={!disabled && !loading}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            aria-invalid={!!error}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : 'center'}
            onFocus={(event) => {
              setFocused(true);
              revealFocused?.();
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[
              styles.input,
              { textAlign: valueAlign, writingDirection: valueDirection },
              valueDirection === 'ltr' && styles.latin,
              multiline && styles.inputMultiline,
              inputMinHeight,
              Platform.OS === 'web' && styles.webInput,
            ]}
            {...inputProps}
          />
          {loading ? <ActivityIndicator size="small" color={colors.placeholder} /> : endAccessory}
        </View>
        {children}
        {!!error && (
          <AppText variant="caption" color="danger" style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </AppText>
        )}
      </View>
    );
  }),
);

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
  },
  label: {
    marginBottom: 6,
  },
  field: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  fieldMultiline: {
    height: 'auto',
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  disabled: {
    backgroundColor: colors.surfaceMuted,
    opacity: 0.7,
  },
  input: {
    flex: 1,
    // Lets the input shrink to its field on web: a browser <input> otherwise keeps its intrinsic
    // width (~20 characters) and, in narrow fields (the three name columns of Register), overflows
    // its box and draws its text over the neighbouring fields and off the card.
    minWidth: 0,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fontFamily.arabic[400],
    fontSize: 14,
    color: colors.textPrimary,
  },
  inputMultiline: {
    height: 'auto',
    lineHeight: 20,
  },
  latin: {
    fontFamily: fontFamily.latin[500],
    fontSize: 13.5,
  },
  webInput: {
    // react-native-web renders a native <input>; remove the browser focus ring (the border shows focus).
    outlineStyle: 'none',
  } as object,
  error: {
    marginTop: 4,
  },
});


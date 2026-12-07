import { forwardRef, memo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { IconName } from '@/design-system';

import { Icon } from './icon';
import { TextField, type TextFieldProps, type TextInputHandle } from './text-field';

export type PasswordInputProps = Omit<
  TextFieldProps,
  'secureTextEntry' | 'endAccessory' | 'valueDirection' | 'keyboardType' | 'autoCapitalize' | 'autoCorrect'
> & {
  /** Start icon. Design reference 5: lock (password), key (new password), verified_user (confirmation). */
  icon?: IconName;
  /** Platform autofill hint: "current-password" (login / current) or "new-password" (registration / reset). */
  autoComplete?: 'current-password' | 'new-password' | 'password';
  /** Extra content under the field, e.g. <PasswordStrengthMeter />. */
  children?: ReactNode;
};

/**
 * The single password field used everywhere (registration, login, reset, and the future change
 * password screen). Design reference 5: eye toggle inside the field (left in RTL), icon at the start.
 *
 * Every instance keeps its own visibility state, toggling never changes or clears the value, and
 * the field stays a native secure input when hidden (no autocorrect/capitalization, OS autofill).
 */
export const PasswordInput = memo(
  forwardRef<TextInputHandle, PasswordInputProps>(function PasswordInput(
    { icon = 'lock', autoComplete = 'current-password', disabled, ...props },
    ref,
  ) {
    const [visible, setVisible] = useState(false);

    return (
      <TextField
        ref={ref}
        {...props}
        icon={icon}
        disabled={disabled}
        secureTextEntry={!visible}
        autoComplete={autoComplete}
        textContentType={autoComplete === 'new-password' ? 'newPassword' : 'password'}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        valueDirection="ltr"
        valueAlign="right"
        endAccessory={
          <Pressable
            onPress={() => setVisible((v) => !v)}
            disabled={disabled}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            accessibilityState={{ checked: visible }}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
            <Icon name={visible ? 'visibility' : 'visibility_off'} size={20} color="textSecondary" />
          </Pressable>
        }
      />
    );
  }),
);

const styles = StyleSheet.create({
  toggle: {
    padding: 2,
  },
  pressed: {
    opacity: 0.6,
  },
});

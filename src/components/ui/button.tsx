import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { colors, radius, type ColorToken, type IconName } from '@/design-system';

import { AppText, SINGLE_LINE_LABEL } from './app-text';
import { Icon } from './icon';

type ButtonVariant = 'primary' | 'accent' | 'strong' | 'secondary';

const VARIANTS: Record<ButtonVariant, { background: ColorToken; label: ColorToken; border?: ColorToken; height: number }> = {
  primary: { background: 'primary', label: 'onPrimary', height: 52 },
  accent: { background: 'accentStrong', label: 'onAccent', height: 52 },
  /** Auth screens' primary action (design screens 6-9). */
  strong: { background: 'primaryStrong', label: 'onPrimary', height: 52 },
  /** Low-emphasis outlined action, e.g. "الدخول كزائر". */
  secondary: { background: 'surfaceMuted', label: 'textPrimary', border: 'borderStrong', height: 44 },
};

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  /** Shows a spinner and blocks presses (prevents double submission). */
  loading?: boolean;
  icon?: IconName;
};

/** Full-width call-to-action button. */
export const Button = memo(function Button({ label, variant = 'primary', loading = false, disabled, icon, ...rest }: ButtonProps) {
  const tokens = VARIANTS[variant];
  const inactive = !!disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors[tokens.background], height: tokens.height },
        tokens.border && { borderWidth: 1, borderColor: colors[tokens.border] },
        pressed && styles.pressed,
        inactive && !loading && styles.disabled,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={colors[tokens.label]} />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={18} color="fieldIcon" />}
          <AppText
            variant={variant === 'secondary' ? 'buttonSecondary' : 'button'}
            color={tokens.label}
            align="center"
            {...SINGLE_LINE_LABEL}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
    paddingHorizontal: 12,
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.55,
  },
});

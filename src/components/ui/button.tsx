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

/**
 * Labels longer than this (e.g. a service's booking action "احصل على عرض سعر لباقة ...") use a
 * smaller font and may wrap to two lines inside the same button height, instead of one shrunken,
 * clipped line. Short labels keep the single-line style.
 */
const LONG_LABEL = 26;
/** Two lines of 13.5/19 fit the 52px (and 44px) button heights with room to spare. */
const LONG_LABEL_TEXT = { numberOfLines: 2, adjustsFontSizeToFit: true, minimumFontScale: 0.8 } as const;

/** Full-width call-to-action button. */
export const Button = memo(function Button({ label, variant = 'primary', loading = false, disabled, icon, ...rest }: ButtonProps) {
  const tokens = VARIANTS[variant];
  const inactive = !!disabled || loading;
  const long = label.length > LONG_LABEL;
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
            style={long ? styles.longLabel : styles.label}
            {...(long ? LONG_LABEL_TEXT : SINGLE_LINE_LABEL)}>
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
  /** Lets the label take the room left by the icon (and wrap there) instead of overflowing. */
  label: { flexShrink: 1 },
  longLabel: { flexShrink: 1, fontSize: 13.5, lineHeight: 19 },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.55,
  },
});

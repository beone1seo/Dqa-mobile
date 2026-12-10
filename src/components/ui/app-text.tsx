import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, textVariants, type ColorToken, type TextVariant } from '@/design-system';

export type AppTextProps = TextProps & {
  /** Typography variant from the design system. */
  variant?: TextVariant;
  /** Color token from the design system. */
  color?: ColorToken;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
};

/**
 * The only text primitive used by DQA screens. It applies the shared typography
 * tokens, so font family and weight always come from the design system.
 *
 * Android: the default `highQuality` line breaker can need slightly more width than the width
 * Yoga measured for shrink-wrapped Arabic text (custom font, RTL). The last word then wraps onto a
 * second line that the one-line-high Text clips, e.g. the button "الدخول كزائر" rendered as
 * "الدخول" and "تسجيل الدخول" as "تسجيل", depending on device and font scale. The `simple`
 * strategy breaks lines exactly as measured. Callers can still override it (iOS/web ignore it).
 */
/**
 * Props for one-line action labels (buttons, menu actions). A label that is shrink-wrapped by a
 * centered row can still need a few pixels more than measured on some Android devices; instead of
 * wrapping its last word onto a clipped second line ("تسجيل الدخول" shown as "تسجيل"), it stays
 * on one line and scales down slightly if needed.
 */
export const SINGLE_LINE_LABEL = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.85 } as const;

export function AppText({ variant = 'body', color = 'textPrimary', align, style, ...rest }: AppTextProps) {
  return (
    <Text
      textBreakStrategy="simple"
      style={[styles[variant], { color: colors[color] }, align && { textAlign: align }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create(textVariants);

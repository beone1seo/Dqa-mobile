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

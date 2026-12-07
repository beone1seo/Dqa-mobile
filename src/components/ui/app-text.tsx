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
 */
export function AppText({ variant = 'body', color = 'textPrimary', align, style, ...rest }: AppTextProps) {
  return (
    <Text
      style={[styles[variant], { color: colors[color] }, align && { textAlign: align }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create(textVariants);

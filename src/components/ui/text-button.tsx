import { memo } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import type { ColorToken } from '@/design-system';

import { AppText } from './app-text';

export type TextButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  color?: ColorToken;
};

/** Low-emphasis text action, e.g. "Skip". */
export const TextButton = memo(function TextButton({ label, color = 'textSecondary', ...rest }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={12}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
      {...rest}>
      <AppText variant="label" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  base: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  pressed: {
    opacity: 0.6,
  },
});

import { StyleSheet, Text, View, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { colors, textVariants, type ColorToken, type TextVariant } from '@/design-system';

export type AppTextProps = TextProps & {
  /** Typography variant from the design system. */
  variant?: TextVariant;
  /** Color token from the design system. */
  color?: ColorToken;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  fitLabel?: boolean;
};

export const SINGLE_LINE_LABEL = { numberOfLines: 1, fitLabel: true } as const;

/** Extra width measured with the invisible copy (about 4 tatweel widths, ~12-16px). */
const LABEL_SLACK = 'ــــ';

/** Style keys that place the label's box; they move to the wrapper of a `fitLabel` text. */
const LAYOUT_KEYS = new Set<string>([
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'position',
  'top',
  'bottom',
  'left',
  'right',
  'start',
  'end',
  'width',
  'minWidth',
  'maxWidth',
  'zIndex',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginStart',
  'marginEnd',
  'marginHorizontal',
  'marginVertical',
  'transform',
]);

export function AppText({ variant = 'body', color = 'textPrimary', align, style, fitLabel, children, ...rest }: AppTextProps) {
  const textStyle = [styles[variant], { color: colors[color] }, align && { textAlign: align }, style];
  if (!fitLabel) {
    return (
      <Text textBreakStrategy="simple" style={textStyle} {...rest}>
        {children}
      </Text>
    );
  }

  const flat = (StyleSheet.flatten(textStyle) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) (LAYOUT_KEYS.has(key) ? outer : inner)[key] = value;
  // A label in a shrink-wrapped box is centered over its slack; a stretched one keeps its alignment.
  const stretched = Number(outer.flex ?? 0) > 0 || Number(outer.flexGrow ?? 0) > 0 || outer.width !== undefined || outer.alignSelf === 'stretch';
  const textAlign = (inner.textAlign as TextStyle['textAlign']) ?? (stretched ? undefined : 'center');

  return (
    <View style={outer as ViewStyle}>
      <Text
        textBreakStrategy="simple"
        numberOfLines={1}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={[inner as TextStyle, styles.ghost]}>
        {children}
        {LABEL_SLACK}
      </Text>
      <Text textBreakStrategy="simple" {...rest} numberOfLines={1} style={[inner as TextStyle, styles.overlay, textAlign && { textAlign }]}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ...textVariants,
  ghost: { opacity: 0 },
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
});

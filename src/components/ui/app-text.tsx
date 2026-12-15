import { StyleSheet, Text, View, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { colors, textVariants, type ColorToken, type TextVariant } from '@/design-system';

export type AppTextProps = TextProps & {
  /** Typography variant from the design system. */
  variant?: TextVariant;
  /** Color token from the design system. */
  color?: ColorToken;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  /**
   * One-line label that must never lose a word (buttons, menu actions, chips, tags). Spread
   * `SINGLE_LINE_LABEL` instead of setting it by hand.
   */
  fitLabel?: boolean;
};

/**
 * Props for one-line action labels (buttons, menu actions, chips, tags).
 *
 * Why not just `numberOfLines={1}`: on the customer's Android phone, Arabic text in a shrink-wrapped
 * box (a centered row, a pill, a chip) needs a few pixels more than the width Yoga measured. Android
 * then breaks the line before the last word and the one-line box shows only the first word:
 * "تسجيل الدخول" / "تسجيل الخروج" -> "تسجيل", "الدخول كزائر" -> "الدخول", "تغيير الملف" -> "تغيير",
 * "تم الرد" -> "تم". `textBreakStrategy="simple"` (2026-12-09) and `adjustsFontSizeToFit`
 * (2026-12-10) did not fix it on that device (videos of 2026-12-15).
 *
 * `fitLabel` sizes the label's box from an invisible copy of the text plus a little extra width
 * and draws the visible text over that box, so the visible line always has spare room.
 */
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

/**
 * The only text primitive used by DQA screens. It applies the shared typography
 * tokens, so font family and weight always come from the design system.
 *
 * Android: the default `highQuality` line breaker can need slightly more width than the width
 * Yoga measured for shrink-wrapped Arabic text (custom font, RTL). The `simple` strategy breaks
 * lines exactly as measured; one-line labels additionally use `fitLabel` (see SINGLE_LINE_LABEL).
 */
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

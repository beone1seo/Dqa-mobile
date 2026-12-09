import { useFonts } from 'expo-font';
import { memo } from 'react';
import { I18nManager, StyleSheet, Text, View } from 'react-native';

import {
  colors,
  DIRECTIONAL_ICONS,
  ICON_FONT,
  ICON_FONT_FAMILY,
  ICON_GLYPHS,
  iconSize,
  type ColorToken,
  type IconName,
} from '@/design-system';

export type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorToken;
  /** Layout direction. Directional icons (arrows, chevrons) are mirrored in RTL. Defaults to the app direction. */
  direction?: 'ltr' | 'rtl';
  accessibilityLabel?: string;
};

/**
 * Material Symbols Outlined icon. The icon font is loaded lazily the first time
 * an icon is rendered, so screens without icons do not pay for it.
 */
export const Icon = memo(function Icon({
  name,
  size = iconSize.lg,
  color = 'textPrimary',
  direction = I18nManager.isRTL ? 'rtl' : 'ltr',
  accessibilityLabel,
}: IconProps) {
  const [loaded] = useFonts(ICON_FONT);
  const box = { width: size, height: size };

  if (!loaded) return <View style={box} />;

  // Names can come from the backend (services catalogue); an unknown one draws a neutral icon, never crashes.
  const mirrored = direction === 'rtl' && DIRECTIONAL_ICONS.has(name);
  return (
    <Text
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      allowFontScaling={false}
      style={[
        styles.glyph,
        box,
        { fontSize: size, lineHeight: size, color: colors[color] },
        mirrored && styles.mirrored,
      ]}>
      {String.fromCodePoint(ICON_GLYPHS[name] ?? ICON_GLYPHS.folder_open)}
    </Text>
  );
});

const styles = StyleSheet.create({
  glyph: {
    fontFamily: ICON_FONT_FAMILY,
    textAlign: 'center',
    includeFontPadding: false,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
});

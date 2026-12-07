// Subpath import: bundles only the 400 weight instead of all 14 Material Symbols variants.
import { MaterialSymbols_400Regular } from '@expo-google-fonts/material-symbols/400Regular';

/**
 * Material Symbols Outlined (weight 400) is the only icon set used by DQA,
 * on mobile and on the website.
 *
 * Icons render as font glyphs, so each name maps to its codepoint.
 * Names are the official Material Symbols names (https://fonts.google.com/icons),
 * which the website uses as ligatures, so both platforms share one vocabulary.
 * To add an icon, look up its codepoint on fonts.google.com/icons and add it here.
 */
export const ICON_FONT_FAMILY = 'MaterialSymbolsOutlined_400';
export const ICON_FONT = { [ICON_FONT_FAMILY]: MaterialSymbols_400Regular };

export const ICON_GLYPHS = {
  arrow_back: 0xe5c4,
  arrow_forward: 0xe5c8,
  chevron_left: 0xe5cb,
  chevron_right: 0xe5cc,
  close: 0xe5cd,
  check: 0xe5ca,
  check_circle: 0xe86c,
  info: 0xe88e,
  error: 0xe000,
  warning: 0xe002,
  search: 0xe8b6,
  home: 0xe88a,
  person: 0xe7fd,
  settings: 0xe8b8,
  notifications: 0xe7f4,
  menu: 0xe5d2,
  more_vert: 0xe5d4,
  visibility: 0xe8f4,
  visibility_off: 0xe8f5,
  description: 0xe873,
  upload_file: 0xe9fc,
  download: 0xf090,
  call: 0xe0b0,
  mail: 0xe158,
  logout: 0xe9ba,
  lock: 0xe897,
  key: 0xe73c,
  schedule: 0xe8b5,
  explore: 0xe87a,
  badge: 0xea67,
  verified_user: 0xe8e8,
  radio_button_unchecked: 0xe836,
  mark_email_read: 0xf18c,
} as const;

export type IconName = keyof typeof ICON_GLYPHS;

/** Standard icon sizes. */
export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;

/** Directional icons that must be mirrored in right-to-left layouts. */
export const DIRECTIONAL_ICONS: ReadonlySet<IconName> = new Set([
  'arrow_back',
  'arrow_forward',
  'chevron_left',
  'chevron_right',
  'logout',
]);

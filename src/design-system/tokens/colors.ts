/**
 * DQA color palette. Values are sampled from the approved designs.
 * Keep in sync with design-system/web/tokens.css at the workspace root.
 */
export const palette = {
  navy900: '#081A33', // splash backdrop base
  navy800: '#0A1F3C', // primary brand navy (buttons, headings)
  navy700: '#142B4F', // auth primary button, form labels
  slate600: '#354766', // secondary text
  orange500: '#F05A22', // brand accent
  orange700: '#AC3400', // strong call-to-action, links
  orange400: '#F28C28', // input icons, password strength
  blue100: '#D6E3FF', // inactive indicators
  blue200: '#B4C7EC', // muted text on dark surfaces
  blue150: '#D9E5FF', // input borders
  gray300: '#CFD2DA', // secondary button border
  gray50: '#F4F6F9', // secondary surfaces (guest button, strength card)
  slate400: '#7F91B4', // placeholders, inactive marks
  red600: '#C0362C', // validation errors
  green700: '#047857', // success and WhatsApp icons
  white: '#FFFFFF',
} as const;

export const colors = {
  background: palette.white,
  backgroundInverse: palette.navy900,

  textPrimary: palette.navy800,
  textSecondary: palette.slate600,
  textInverse: palette.white,
  textInverseMuted: palette.blue200,
  textAccent: palette.orange500,

  primary: palette.navy800,
  onPrimary: palette.white,
  accent: palette.orange500,
  accentStrong: palette.orange700,
  onAccent: palette.white,

  link: palette.orange700,
  danger: palette.red600,
  success: palette.green700,

  // Forms
  surfaceMuted: palette.gray50,
  fieldBorder: palette.blue150,
  /** Focused input border (global input standard, docs/inputs.md): brand orange. */
  fieldBorderFocus: palette.orange500,
  fieldIcon: palette.orange400,
  placeholder: palette.slate400,
  borderStrong: palette.gray300,
  primaryStrong: palette.navy700,
  textLabel: palette.navy700,
  strengthOn: palette.orange400,
  strengthOff: palette.blue100,

  indicatorActive: palette.orange500,
  indicatorInactive: palette.blue100,
} as const;

export type ColorToken = keyof typeof colors;

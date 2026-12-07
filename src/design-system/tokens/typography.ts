import type { TextStyle } from 'react-native';

/**
 * DQA typography standard (shared with the website):
 *   - Arabic content  -> IBM Plex Sans Arabic 400 / 500 / 600 / 700
 *   - Latin / English -> Plus Jakarta Sans    500 / 600 / 700 / 800
 *   - Monospace       -> Spline Sans Mono     500 (codes, identifiers, reference numbers)
 *
 * In React Native each weight is registered as its own family (see ../fonts.ts),
 * so styles select the family by weight and never set `fontWeight`
 * (that breaks custom fonts on Android).
 */
export const fontFamily = {
  arabic: {
    400: 'IBMPlexSansArabic_400Regular',
    500: 'IBMPlexSansArabic_500Medium',
    600: 'IBMPlexSansArabic_600SemiBold',
    700: 'IBMPlexSansArabic_700Bold',
  },
  latin: {
    500: 'PlusJakartaSans_500Medium',
    600: 'PlusJakartaSans_600SemiBold',
    700: 'PlusJakartaSans_700Bold',
    800: 'PlusJakartaSans_800ExtraBold',
  },
  mono: {
    500: 'SplineSansMono_500Medium',
  },
} as const;

export type FontScript = keyof typeof fontFamily;

/** Text variants used across the app. Sizes are calibrated against the approved designs. */
export const textVariants = {
  /** Onboarding headline (Arabic). */
  headline: { fontFamily: fontFamily.arabic[700], fontSize: 30, lineHeight: 42 },
  /** Screen title on auth screens (Arabic). */
  title: { fontFamily: fontFamily.arabic[700], fontSize: 30, lineHeight: 40 },
  /** Form field label (Arabic). */
  fieldLabel: { fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 20 },
  /** Text typed into inputs. */
  input: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 20 },
  /** Small helper / error text (Arabic). */
  caption: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18 },
  /** Emphasized small text (Arabic). */
  captionStrong: { fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 18 },
  /** Secondary button label (Arabic). */
  buttonSecondary: { fontFamily: fontFamily.arabic[600], fontSize: 14.5, lineHeight: 22 },
  /** OTP digit. */
  otpDigit: { fontFamily: fontFamily.latin[700], fontSize: 22, lineHeight: 28 },
  /** Splash tagline (Arabic). */
  tagline: { fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30 },
  /** Body copy (Arabic). */
  body: { fontFamily: fontFamily.arabic[400], fontSize: 13.5, lineHeight: 21 },
  /** Small interactive labels such as "Skip" (Arabic). */
  label: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 20 },
  /** Button labels (Arabic). */
  button: { fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24 },
  /** Large Latin brand wordmark ("DQA" on the splash). */
  brandDisplay: { fontFamily: fontFamily.latin[800], fontSize: 28, lineHeight: 34, letterSpacing: 4 },
  /** Small Latin brand wordmark (headers). */
  brand: { fontFamily: fontFamily.latin[800], fontSize: 15, lineHeight: 20, letterSpacing: 1.2 },
  /** Latin all-caps overline ("FINANCIAL SOLUTIONS & AUDITING"). */
  overline: { fontFamily: fontFamily.latin[600], fontSize: 11, lineHeight: 16, letterSpacing: 1.8 },
  /** Codes, identifiers, reference numbers. */
  code: { fontFamily: fontFamily.mono[500], fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textVariants;

// Import each weight from its own subpath: the package index require()s every weight,
// which would bundle ~20 MB of unused font files.
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { SplineSansMono_500Medium } from '@expo-google-fonts/spline-sans-mono/500Medium';

import { fontFamily } from './tokens/typography';

/**
 * Text font files loaded once at startup (see src/app/_layout.tsx).
 * Keys must match the family names in tokens/typography.ts.
 */
export const TEXT_FONTS = {
  [fontFamily.arabic[400]]: IBMPlexSansArabic_400Regular,
  [fontFamily.arabic[500]]: IBMPlexSansArabic_500Medium,
  [fontFamily.arabic[600]]: IBMPlexSansArabic_600SemiBold,
  [fontFamily.arabic[700]]: IBMPlexSansArabic_700Bold,
  [fontFamily.latin[500]]: PlusJakartaSans_500Medium,
  [fontFamily.latin[600]]: PlusJakartaSans_600SemiBold,
  [fontFamily.latin[700]]: PlusJakartaSans_700Bold,
  [fontFamily.latin[800]]: PlusJakartaSans_800ExtraBold,
  [fontFamily.mono[500]]: SplineSansMono_500Medium,
};

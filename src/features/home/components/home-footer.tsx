import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { colors, fontFamily, spacing } from '@/design-system';
import { openLegalDocument } from '@/features/legal/components/legal-links';

import { SocialSection } from './social-section';

/** End of the Home scroll content: social channels, legal links and copyright. */
export const HomeFooter = memo(function HomeFooter({ onOpenUrl }: { onOpenUrl: (url: string) => void }) {
  return (
    <View style={styles.footer}>
      <SocialSection onOpen={onOpenUrl} />
      <View style={styles.links}>
        <Pressable onPress={() => openLegalDocument('terms', 'page')} accessibilityRole="link" hitSlop={6}>
          <AppText style={styles.link}>الشروط والأحكام</AppText>
        </Pressable>
        <View style={styles.divider} />
        <Pressable onPress={() => openLegalDocument('privacy', 'page')} accessibilityRole="link" hitSlop={6}>
          <AppText style={styles.link}>سياسة الخصوصية</AppText>
        </Pressable>
      </View>
      <AppText style={styles.copyright}>© {new Date().getFullYear()} دقة للحلول المالية والمراجعة. جميع الحقوق محفوظة.</AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  footer: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderTopWidth: 1, borderTopColor: '#EDF0F5', backgroundColor: colors.background },
  links: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  link: { fontFamily: fontFamily.arabic[600], fontSize: 12, lineHeight: 18, color: colors.link },
  divider: { width: 1, height: 12, backgroundColor: colors.borderStrong },
  // Full width (centered text): the long copyright wraps; shrink-wrapped it could gain a clipped line.
  copyright: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 11, lineHeight: 17, color: colors.placeholder, textAlign: 'center' },
});

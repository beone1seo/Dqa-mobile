import { router } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { fontFamily } from '@/design-system';

import { LEGAL_DOCUMENTS, LEGAL_ROUTES, type LegalDocumentId } from '../legal';

/**
 * Opens a legal document over the current screen. It is pushed (never replaces), so going back
 * returns to the same screen with its state, e.g. a registration form in progress, intact.
 */
export const openLegalDocument = (id: LegalDocumentId) => router.push(LEGAL_ROUTES[id]);

/** Inline link to a legal document, for use inside an <AppText> (e.g. the consent label). */
export function LegalTextLink({ id, label }: { id: LegalDocumentId; label: string }) {
  return (
    <AppText variant="label" color="link" style={styles.inlineLink} onPress={() => openLegalDocument(id)} accessibilityRole="link" suppressHighlighting={false}>
      {label}
    </AppText>
  );
}

/** "الشروط والأحكام · سياسة الخصوصية": persistent access from the auth screens' footer. */
export const LegalLinks = memo(function LegalLinks() {
  return (
    <View style={styles.row} accessibilityRole="none">
      <AppText variant="caption" color="textSecondary" onPress={() => openLegalDocument('terms')} accessibilityRole="link" style={styles.link}>
        {LEGAL_DOCUMENTS.terms.title}
      </AppText>
      <AppText variant="caption" color="placeholder" importantForAccessibility="no">
        ·
      </AppText>
      <AppText variant="caption" color="textSecondary" onPress={() => openLegalDocument('privacy')} accessibilityRole="link" style={styles.link}>
        {LEGAL_DOCUMENTS.privacy.title}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  inlineLink: {
    fontFamily: fontFamily.arabic[600],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  link: {
    paddingVertical: 6,
  },
});

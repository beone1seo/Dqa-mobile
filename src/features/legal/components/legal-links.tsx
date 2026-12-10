import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { fontFamily } from '@/design-system';

import { useLegalDocuments } from '@/features/pages/use-public-pages';

import { LEGAL_LINK_LABELS, LEGAL_MODAL_ROUTE, LEGAL_ROUTES, type LegalDocumentId, type LegalPresentation } from '../legal';

/**
 * Labels of the links to the registration documents: their published titles (managed in the
 * Dashboard, GET /api/pages/legal/versions); the app's navigation labels only until they are known
 * (first launch offline).
 */
export function useLegalLabels(): Record<LegalDocumentId, string> {
  const { data } = useLegalDocuments();
  const titleOf = (id: LegalDocumentId) => data?.find((doc) => doc.key === id)?.title || LEGAL_LINK_LABELS[id];
  return { terms: titleOf('terms'), privacy: titleOf('privacy') };
}

/**
 * Opens a legal document inside the app (never an external browser or WebView):
 *  - 'modal' (Register): native modal over the form, which stays mounted, so closing it returns to
 *    the exact form state;
 *  - 'page' (elsewhere): a regular screen pushed on the stack; back returns to the previous screen.
 */
export const openLegalDocument = (id: LegalDocumentId, presentation: LegalPresentation = 'page') =>
  presentation === 'modal' ? router.push({ pathname: LEGAL_MODAL_ROUTE, params: { document: id } }) : router.push(LEGAL_ROUTES[id]);

/** Inline link to a legal document, for use inside an <AppText> (e.g. the consent label). Dims while pressed. */
export function LegalTextLink({ id, label, presentation = 'page' }: { id: LegalDocumentId; label: string; presentation?: LegalPresentation }) {
  const [pressed, setPressed] = useState(false);
  return (
    <AppText
      variant="label"
      color="link"
      style={[styles.inlineLink, pressed && styles.pressed]}
      onPress={() => openLegalDocument(id, presentation)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessibilityRole="link"
      suppressHighlighting={false}>
      {label}
    </AppText>
  );
}

function FooterLink({ id, label, presentation }: { id: LegalDocumentId; label: string; presentation: LegalPresentation }) {
  return (
    <Pressable onPress={() => openLegalDocument(id, presentation)} accessibilityRole="link" hitSlop={6} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
    </Pressable>
  );
}

/** "الشروط والأحكام · سياسة الخصوصية": persistent access from the auth screens' footer. */
export const LegalLinks = memo(function LegalLinks({ presentation = 'page' }: { presentation?: LegalPresentation }) {
  const labels = useLegalLabels();
  return (
    <View style={styles.row} accessibilityRole="none">
      <FooterLink id="terms" label={labels.terms} presentation={presentation} />
      <AppText variant="caption" color="placeholder" importantForAccessibility="no">
        ·
      </AppText>
      <FooterLink id="privacy" label={labels.privacy} presentation={presentation} />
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
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  /** Pressed feedback (touch has no hover). */
  pressed: {
    opacity: 0.55,
  },
});

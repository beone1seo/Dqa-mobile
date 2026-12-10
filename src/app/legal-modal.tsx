import { useLocalSearchParams } from 'expo-router';

import { LegalDocumentScreen } from '@/features/legal/components/legal-document-screen';
import { isPageKey } from '@/features/pages/page-routes';

/**
 * Terms of Use / Privacy Policy (or another legal-layout page, by key) opened from Register: presented as a native modal over the
 * Register screen (root stack, `presentation: 'modal'`). Register stays mounted underneath, so
 * closing returns to the exact form state. Same content and layout as the /legal screens.
 */
export default function LegalModalScreen() {
  const { document } = useLocalSearchParams<{ document?: string }>();
  return <LegalDocumentScreen documentId={isPageKey(document) ? document : 'terms'} presentation="modal" />;
}

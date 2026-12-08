import { useLocalSearchParams } from 'expo-router';

import { LegalDocumentScreen } from '@/features/legal/components/legal-document-screen';
import { isLegalDocumentId } from '@/features/legal/legal';

/**
 * Terms of Use / Privacy Policy opened from Register: presented as a native modal over the
 * Register screen (root stack, `presentation: 'modal'`). Register stays mounted underneath, so
 * closing returns to the exact form state. Same content and layout as the /legal screens.
 */
export default function LegalModalScreen() {
  const { document } = useLocalSearchParams<{ document?: string }>();
  return <LegalDocumentScreen documentId={isLegalDocumentId(document) ? document : 'terms'} presentation="modal" />;
}

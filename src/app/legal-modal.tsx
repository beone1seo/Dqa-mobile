import { useLocalSearchParams } from 'expo-router';

import { LegalDocumentScreen } from '@/features/legal/components/legal-document-screen';
import { isPageKey } from '@/features/pages/page-routes';

export default function LegalModalScreen() {
  const { document } = useLocalSearchParams<{ document?: string }>();
  return <LegalDocumentScreen documentId={isPageKey(document) ? document : 'terms'} presentation="modal" />;
}

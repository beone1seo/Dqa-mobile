import { useLocalSearchParams } from 'expo-router';

import { LegalDocumentScreen } from '@/features/legal/components/legal-document-screen';
import { AboutScreen } from '@/features/pages/components/about-screen';
import { isPageKey } from '@/features/pages/page-routes';
import { usePublicPages } from '@/features/pages/use-public-pages';

export default function ContentPageRoute() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const pageKey = isPageKey(key) ? key : 'about';
  const { data } = usePublicPages();
  const layout = data?.find((page) => page.key === pageKey)?.layout;
  if (layout === 'legal') return <LegalDocumentScreen key={pageKey} documentId={pageKey} />;
  return <AboutScreen key={pageKey} pageKey={pageKey} />;
}

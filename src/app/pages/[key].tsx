import { useLocalSearchParams } from 'expo-router';

import { LegalDocumentScreen } from '@/features/legal/components/legal-document-screen';
import { AboutScreen } from '@/features/pages/components/about-screen';
import { isPageKey } from '@/features/pages/page-routes';
import { usePublicPages } from '@/features/pages/use-public-pages';

/**
 * Any managed content page by its stable key (pages added in the Dashboard, notification links),
 * drawn with the design of its layout: "legal" = the legal document screen, otherwise the من نحن
 * screen. Until the page list says which, and for a key it does not know (unpublished page), the
 * من نحن screen loads the page itself and shows its own loading / "غير متاحة" states.
 */
export default function ContentPageRoute() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const pageKey = isPageKey(key) ? key : 'about';
  const { data } = usePublicPages();
  const layout = data?.find((page) => page.key === pageKey)?.layout;
  if (layout === 'legal') return <LegalDocumentScreen key={pageKey} documentId={pageKey} />;
  return <AboutScreen key={pageKey} pageKey={pageKey} />;
}

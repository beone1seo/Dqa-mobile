import { StatusBar } from 'expo-status-bar';
import type { ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { SkeletonGroup } from '@/components/ui/skeleton';
import { colors, pageGutter, spacing } from '@/design-system';

import { ServiceAccordionCardSkeleton } from './service-accordion-card';
import { ServiceHeroSkeleton } from './service-hero';
import { goBack, ServicesHeader } from './services-header';
import { SubServiceCardSkeleton } from './sub-service-card';

/** Shared frame of the services screens: RTL, safe areas, header, scrolling content. */
export function ServicesScreen({ title, children, scrollRef }: { title?: string; children: ReactNode; scrollRef?: Ref<ScrollViewInstance> }) {
  const insets = useSafeAreaInsets();
  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <ServicesHeader title={title} />
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </DirectionView>
  );
}

/** Shown when a route names a service or sub-service that does not exist (stale or mistyped link). */
export function ServiceNotFound() {
  return (
    <ServicesScreen title="الخدمات">
      <View style={styles.notFound}>
        <AppText variant="tagline" align="center">
          الخدمة غير موجودة
        </AppText>
        <AppText variant="body" color="textSecondary" align="center">
          ربما تم تغيير الرابط. ارجع واختر الخدمة من القائمة.
        </AppText>
        <AppText variant="captionStrong" color="accentStrong" align="center" accessibilityRole="link" onPress={goBack} style={styles.backLink}>
          رجوع
        </AppText>
      </View>
    </ServicesScreen>
  );
}

const LIST_PLACEHOLDERS = 5;
const DETAIL_PLACEHOLDERS = 3;

/**
 * The catalogue is loading from the backend (first load only: cached data is shown while it
 * refreshes). Content-shaped placeholders in the layout that will replace them:
 *  - `list`: the service cards of "جميع الخدمات",
 *  - `detail`: a service / health check screen (navy hero, then sub-service cards).
 */
export function CatalogLoading({ label = 'جارٍ تحميل الخدمات…', layout = 'list' }: { label?: string; layout?: 'list' | 'detail' }) {
  if (layout === 'detail') {
    return (
      <View style={styles.skeleton}>
        <SkeletonGroup label={label} inverse>
          <ServiceHeroSkeleton />
        </SkeletonGroup>
        <SkeletonGroup label={label} style={styles.skeleton}>
          {Array.from({ length: DETAIL_PLACEHOLDERS }, (_, index) => (
            <SubServiceCardSkeleton key={index} />
          ))}
        </SkeletonGroup>
      </View>
    );
  }
  return (
    <SkeletonGroup label={label} style={styles.skeleton}>
      {Array.from({ length: LIST_PLACEHOLDERS }, (_, index) => (
        <ServiceAccordionCardSkeleton key={index} />
      ))}
    </SkeletonGroup>
  );
}

/** The catalogue could not be loaded (offline, server error): message and retry. No fallback data. */
export function CatalogError({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <View style={styles.state}>
      <AppText variant="tagline" align="center">
        تعذر تحميل البيانات
      </AppText>
      <AppText variant="body" color="textSecondary" align="center">
        {message ?? 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.'}
      </AppText>
      <Button label="إعادة المحاولة" variant="secondary" onPress={onRetry} />
    </View>
  );
}

/** Nothing published yet. */
export function CatalogEmpty({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.state}>
      <AppText variant="tagline" align="center">
        {title}
      </AppText>
      <AppText variant="body" color="textSecondary" align="center">
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Stretch (texts are centered themselves): shrink-wrapped Arabic paragraphs can gain a clipped
  // extra line on some Android devices.
  state: { paddingTop: spacing.xxl, alignItems: 'stretch', gap: spacing.sm },
  /** Same spacing as the lists / screens the placeholders stand for. */
  skeleton: { gap: spacing.sm },
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.xs, gap: spacing.md },
  notFound: { paddingTop: spacing.xxxl, alignItems: 'stretch', gap: spacing.xs },
  backLink: { paddingTop: spacing.sm },
});

import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { colors, pageGutter, spacing } from '@/design-system';

import { goBack, ServicesHeader } from './services-header';

/** Shared frame of the services screens: RTL, safe areas, header, scrolling content. */
export function ServicesScreen({ title, children }: { title?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <ServicesHeader title={title} />
      <ScrollView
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
        <AppText variant="captionStrong" color="accentStrong" accessibilityRole="link" onPress={goBack} style={styles.backLink}>
          رجوع
        </AppText>
      </View>
    </ServicesScreen>
  );
}

/** The catalogue is loading from the backend. */
export function CatalogLoading({ label = 'جارٍ تحميل الخدمات…' }: { label?: string }) {
  return (
    <View style={styles.state} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.accent} />
      <AppText variant="caption" color="textSecondary" align="center">
        {label}
      </AppText>
    </View>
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
  state: { paddingTop: spacing.xxl, alignItems: 'center', gap: spacing.sm },
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.xs, gap: spacing.md },
  notFound: { paddingTop: spacing.xxxl, alignItems: 'center', gap: spacing.xs },
  backLink: { paddingTop: spacing.sm },
});

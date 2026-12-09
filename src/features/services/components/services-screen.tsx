import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.xs, gap: spacing.md },
  notFound: { paddingTop: spacing.xxxl, alignItems: 'center', gap: spacing.xs },
  backLink: { paddingTop: spacing.sm },
});

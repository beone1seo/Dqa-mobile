import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SpotlightTarget } from '@/api/pages';
import { AppText } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, spacing } from '@/design-system';
import { useAuth } from '@/context/auth-context';
import { servicesNav } from '@/features/services/navigation';

import { useContentPage } from '../use-content-page';
import { AboutSection } from './about-sections';
import { AboutPageSkeleton, PageError } from './page-states';

const PAGE_BACKGROUND = palette.gray50;
const HEADER_BORDER = 'rgba(214, 227, 255, 0.6)';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Spotlight call to action -> an existing app destination:
 *  - contact:      the office contact form on Home (same as the menu's "تواصل معنا"),
 *  - services:     all services,
 *  - health-check: the quick health check,
 *  - register:     the Register screen (a guest leaves guest mode first; a signed-in user, who
 *                  already has an account, gets the services instead).
 * Signed-out users (no app screens yet) are sent to Register or Login.
 */
function useSpotlightAction() {
  const { status, logout } = useAuth();
  return useCallback(
    (target: SpotlightTarget) => {
      if (status === 'signedOut') {
        router.push(target === 'register' ? '/register' : '/login');
        return;
      }
      switch (target) {
        case 'contact':
          servicesNav.contactOffice();
          break;
        case 'health-check':
          servicesNav.openHealthCheck();
          break;
        case 'register':
          if (status === 'guest') {
            void logout().then(() => setTimeout(() => router.push('/register'), 0));
            break;
          }
          servicesNav.openAll();
          break;
        default:
          servicesNav.openAll();
      }
    },
    [status, logout],
  );
}

/**
 * "من نحن" (design reference dqa_about_us.html): header (back, title, DQA mark), then the
 * sections published from the Admin Dashboard (hero, content cards, numbered features, spotlight
 * with its call to action). Reloaded on focus and by pull to refresh; nothing is bundled.
 */
export function AboutScreen({ pageKey = 'about' }: { pageKey?: string }) {
  const insets = useSafeAreaInsets();
  // "من نحن", or any page added in the Dashboard with the "sections" layout (same design).
  const { status, page, refreshing, error, retry, refresh } = useContentPage(pageKey);
  const onAction = useSpotlightAction();
  const sections = Array.isArray(page?.sections) ? page.sections : [];

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          {/* Arrow pointing to the start side (right) of the RTL screen. */}
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
        <AppText style={styles.headerTitle} numberOfLines={2} accessibilityRole="header">
          {page?.title ?? ''}
        </AppText>
        <View style={styles.headerEnd}>
          <LogoMark size={24} tone="dark" />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={
          page ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          {status === 'loading' && !page ? (
            <AboutPageSkeleton />
          ) : status === 'error' && !page ? (
            <PageError message={error} onRetry={retry} />
          ) : (
            sections.map((section, index) => <AboutSection key={section?.id ?? index} section={section} onAction={onAction} />)
          )}
        </View>
      </ScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PAGE_BACKGROUND },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: HEADER_BORDER,
  },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: PAGE_BACKGROUND },
  pressed: { opacity: 0.6 },
  headerTitle: {
    flex: 1,
    fontFamily: fontFamily.arabic[700],
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  /** Same width as the back button, so the title stays centred. */
  headerEnd: { width: 36, alignItems: 'flex-end', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  /** Full width on phones; a centered column on tablets. */
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.lg },
});

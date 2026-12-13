import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarInset } from '@/components/navigation/bottom-tab-bar';
import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { SearchInput } from '@/components/ui/search-input';
import { Toast } from '@/components/ui/toast';
import { colors, pageGutter, spacing } from '@/design-system';
import { ContactSection } from '@/features/home/components/contact-section';
import { HealthCheckCard } from '@/features/home/components/health-check-card';
import { HomeFooter } from '@/features/home/components/home-footer';
import { HomeHeader } from '@/features/home/components/home-header';
import { HomeMenuSheet } from '@/features/home/components/home-menu-sheet';
import { ServicesSection } from '@/features/home/components/services-section';
import { WhyDqaSection } from '@/features/home/components/why-dqa-section';
import { useHome } from '@/features/home/hooks/use-home';
import { servicesNav } from '@/features/services/navigation';
import { NotificationPanel } from '@/features/notifications/components/notification-panel';
import { LogoutDialog } from '@/features/profile/components/logout-dialog';

/**
 * Home (design reference "home screen", Design B, initial + scrolled views): header with the
 * notification bell and the menu, greeting, search, quick health check, services, why DQA, the
 * contact form and the footer (social channels, legal links). The floating tab bar never covers
 * the content (bottom inset). Side menu (left edge) and notification panel (right edge) are
 * independent drawers.
 */
export default function HomeScreen() {
  const home = useHome();
  const insets = useSafeAreaInsets();
  // The floating bar stays over the content: the last section can scroll fully above it.
  const bottomPadding = useTabBarInset(spacing.sm);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const contactY = useRef(0);

  const goToContact = useCallback(() => scrollRef.current?.scrollTo({ y: contactY.current, animated: true }), []);

  // ?focus=contact (services "book with DQA" actions): scroll to the contact form once laid out.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  useEffect(() => {
    if (focus !== 'contact') return;
    const timer = setTimeout(() => {
      goToContact();
      router.setParams({ focus: undefined });
    }, 350);
    return () => clearTimeout(timer);
  }, [focus, goToContact]);

  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <HomeHeader onOpenMenu={home.openMenu} onOpenNotifications={home.openNotifications} unreadCount={home.unreadCount} />
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPadding }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <View style={styles.greeting}>
            <AppText variant="tagline" style={styles.greetingTitle}>
              {home.greeting} 👋
            </AppText>
            <AppText variant="caption" color="textSecondary">
              كيف يمكننا مساعدتك اليوم؟
            </AppText>
          </View>
          <SearchInput
            value={home.query}
            onChangeText={home.setQuery}
            placeholder="ابحث عن خدمة أو استشارة…"
            accessibilityLabel="ابحث عن خدمة أو استشارة"
          />
          <HealthCheckCard onStart={servicesNav.openHealthCheck} />
          <ServicesSection
            services={home.services}
            status={home.servicesState}
            onRetry={home.retryServices}
            onOpenService={servicesNav.openService}
            onShowAll={servicesNav.openAll}
          />
        </View>

        <WhyDqaSection />
        <View onLayout={(event) => (contactY.current = event.nativeEvent.layout.y)}>
          <ContactSection />
        </View>
        <HomeFooter onOpenUrl={home.openUrl} />
      </ScrollView>

      <HomeMenuSheet
        visible={home.menuOpen}
        isGuest={home.isGuest}
        onClose={home.closeMenu}
        onSessionAction={home.leaveSession}
        onContact={goToContact}
        onComingSoon={home.showComingSoon}
      />
      <NotificationPanel visible={home.notificationsOpen} onClose={home.closeNotifications} onRequestLogin={home.leaveSession} />
      <LogoutDialog visible={home.logoutOpen} onClose={home.closeLogout} />
      {home.welcome && <Toast message={home.welcome} onHide={home.hideWelcome} durationMs={5000} />}
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  top: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.md },
  greeting: { alignItems: 'flex-start' },
  greetingTitle: { fontSize: 18, lineHeight: 28 },
});

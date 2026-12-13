import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useCallback } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { BottomTabBar, type BottomTab } from '@/components/navigation/bottom-tab-bar';
import { COMING_SOON } from '@/features/home/home-content';

/**
 * Bottom navigation items of the design reference ("home screen", Design B), in reading order.
 * Home, "المستندات" (مستنداتي) and "حسابي" (profile) have screens; "طلباتي" is shown as designed and
 * tells the user it is coming soon (no placeholder screens, no redirect to unrelated pages).
 * Give one a route (kind: 'route') once its screen exists under src/app/(tabs).
 */
const TABS: readonly BottomTab[] = [
  { kind: 'route', name: 'index', href: '/', label: 'الرئيسية', icon: 'home' },
  { kind: 'pending', name: 'orders', label: 'طلباتي', icon: 'assignment' },
  { kind: 'route', name: 'documents', href: '/documents', label: 'المستندات', icon: 'folder_open' },
  { kind: 'route', name: 'profile', href: '/profile', label: 'حسابي', icon: 'person' },
];

/**
 * Main tabs: the screens fill the window and the floating bar is drawn over them, so content
 * scrolls underneath it (screens pad their end with useTabBarInset). One implementation for iOS,
 * Android and web, on Expo Router's headless tabs.
 */
export default function AppTabs() {
  const showComingSoon = useCallback(() => Alert.alert(COMING_SOON.title, COMING_SOON.message), []);
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      {/*
        Route declarations: Expo Router builds the tabs navigator from the TabTriggers written
        directly here (it cannot look inside <BottomTabBar>). One per screen file in src/app/(tabs);
        never shown (the floating bar below draws the visible items). "explore" has no bar item.
      */}
      <TabList style={styles.declarations} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <TabTrigger name="index" href="/" />
        <TabTrigger name="documents" href="/documents" />
        <TabTrigger name="profile" href="/profile" />
        <TabTrigger name="explore" href="/explore" />
      </TabList>
      <BottomTabBar tabs={TABS} onPending={showComingSoon} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  declarations: { display: 'none' },
});

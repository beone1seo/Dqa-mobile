import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { BottomTabBar, type BottomTab } from '@/components/navigation/bottom-tab-bar';

/**
 * Bottom navigation items of the design reference ("home screen", Design B), in reading order.
 * Each one has its screen under src/app/(tabs).
 */
const TABS: readonly BottomTab[] = [
  { name: 'index', href: '/', label: 'الرئيسية', icon: 'home' },
  { name: 'requests', href: '/requests', label: 'طلباتي', icon: 'assignment' },
  { name: 'documents', href: '/documents', label: 'المستندات', icon: 'folder_open' },
  { name: 'profile', href: '/profile', label: 'حسابي', icon: 'person' },
];

/**
 * Main tabs: the screens fill the window and the floating bar is drawn over them, so content
 * scrolls underneath it (screens pad their end with useTabBarInset). One implementation for iOS,
 * Android and web, on Expo Router's headless tabs.
 */
export default function AppTabs() {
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
        <TabTrigger name="requests" href="/requests" />
        <TabTrigger name="documents" href="/documents" />
        <TabTrigger name="profile" href="/profile" />
        <TabTrigger name="explore" href="/explore" />
      </TabList>
      <BottomTabBar tabs={TABS} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  declarations: { display: 'none' },
});

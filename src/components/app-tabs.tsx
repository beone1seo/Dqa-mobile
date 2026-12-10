import { TabSlot, Tabs } from 'expo-router/ui';
import { useCallback } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { BottomTabBar, type BottomTab } from '@/components/navigation/bottom-tab-bar';
import { COMING_SOON } from '@/features/home/home-content';

/**
 * Bottom navigation items of the design reference ("home screen", Design B), in reading order.
 * Only Home has a screen today; "طلباتي", "المستندات" and "حسابي" are shown as designed and tell
 * the user they are coming soon (no placeholder screens, no redirect to unrelated pages).
 * Give one a route (kind: 'route') once its screen exists under src/app/(tabs).
 */
const TABS: readonly BottomTab[] = [
  { kind: 'route', name: 'index', href: '/', label: 'الرئيسية', icon: 'home' },
  { kind: 'pending', name: 'orders', label: 'طلباتي', icon: 'assignment' },
  { kind: 'pending', name: 'documents', label: 'المستندات', icon: 'folder_open' },
  { kind: 'pending', name: 'account', label: 'حسابي', icon: 'person' },
];

/**
 * Main tabs: the screen above, the bar docked below it (it never covers content and owns the
 * bottom safe area). One implementation for iOS, Android and web, on Expo Router's headless tabs.
 */
export default function AppTabs() {
  const showComingSoon = useCallback(() => Alert.alert(COMING_SOON.title, COMING_SOON.message), []);
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <BottomTabBar tabs={TABS} onPending={showComingSoon} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
});

import { TabSlot, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { FloatingTabBar, type FloatingTab } from '@/components/navigation/floating-tab-bar';

/** The app's existing tab destinations (src/app/(tabs)). */
const TABS: readonly FloatingTab[] = [
  { name: 'index', href: '/', label: 'الرئيسية', icon: 'home' },
  { name: 'explore', href: '/explore', label: 'استكشف', icon: 'explore' },
];

/**
 * Main tabs: the screens fill the whole window and the floating bar is drawn over them, so content
 * scrolls underneath it (screens pad their end with useFloatingTabBarInset). One implementation for
 * iOS, Android and web, on Expo Router's headless tabs.
 */
export default function AppTabs() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <FloatingTabBar tabs={TABS} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
});

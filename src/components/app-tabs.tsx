import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { BottomTabBar, type BottomTab } from '@/components/navigation/bottom-tab-bar';

const TABS: readonly BottomTab[] = [
  { name: 'index', href: '/', label: 'الرئيسية', icon: 'home' },
  { name: 'requests', href: '/requests', label: 'طلباتي', icon: 'assignment' },
  { name: 'documents', href: '/documents', label: 'المستندات', icon: 'folder_open' },
  { name: 'profile', href: '/profile', label: 'حسابي', icon: 'person' },
];

export default function AppTabs() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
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

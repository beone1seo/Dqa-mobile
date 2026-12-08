import { TabList, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentRef, Ref } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, radius, spacing, type IconName } from '@/design-system';

/** Height of the floating bar itself. */
export const FLOATING_TAB_BAR_HEIGHT = 64;
/** Gap between the bar and the screen edges (sides, and bottom when there is no safe-area inset). */
const EDGE_GAP = 14;

/**
 * Bottom distance of the bar: it floats above the home indicator (iOS) / navigation bar (Android),
 * or EDGE_GAP above the screen edge when there is no inset.
 */
export function floatingTabBarBottom(bottomInset: number): number {
  return Math.max(bottomInset, EDGE_GAP) + (bottomInset > 0 ? 6 : 0);
}

/**
 * Padding a scrolling screen inside the tabs needs at its end so its last content can scroll
 * above the floating bar instead of being hidden behind it.
 */
export function useFloatingTabBarInset(extra: number = spacing.md): number {
  const insets = useSafeAreaInsets();
  return floatingTabBarBottom(insets.bottom) + FLOATING_TAB_BAR_HEIGHT + extra;
}

export type FloatingTab = {
  /** Route name inside the (tabs) group. */
  name: string;
  href: '/' | '/explore';
  label: string;
  icon: IconName;
};

/**
 * Floating bottom navigation (inspired by modern social apps): a rounded, elevated bar inset from
 * the screen edges, fixed above the safe area while the content scrolls underneath it.
 * Selected: brand orange icon on a soft pill + bold label; pressed: dimmed pill; inactive: slate.
 */
export function FloatingTabBar({ tabs }: { tabs: readonly FloatingTab[] }) {
  const insets = useSafeAreaInsets();
  return (
    // row-reverse puts the first tab on the right (Arabic reading order) on every platform.
    <TabList
      style={[
        styles.bar,
        {
          bottom: floatingTabBarBottom(insets.bottom),
          left: EDGE_GAP + insets.left,
          right: EDGE_GAP + insets.right,
        },
      ]}>
      {tabs.map((tab) => (
        <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
          <TabItem icon={tab.icon} label={tab.label} />
        </TabTrigger>
      ))}
    </TabList>
  );
}

type TabItemProps = TabTriggerSlotProps & { icon: IconName; label: string };

function TabItem({ icon, label, isFocused, ref, ...props }: TabItemProps) {
  return (
    <Pressable
      {...props}
      // expo-router types this ref as RefAttributes<View>; at runtime it is the host element ref.
      ref={ref as Ref<ComponentRef<typeof Pressable>>}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      hitSlop={4}
      style={styles.item}>
      {({ pressed }) => (
        <>
          <View style={[styles.pill, isFocused && styles.pillSelected, pressed && styles.pillPressed]}>
            <Icon name={icon} size={24} color={isFocused ? 'accent' : 'textSecondary'} />
          </View>
          <AppText
            variant={isFocused ? 'captionStrong' : 'caption'}
            color={isFocused ? 'accent' : 'textSecondary'}
            numberOfLines={1}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    height: FLOATING_TAB_BAR_HEIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(10, 31, 60, 0.08)',
    boxShadow: '0 10px 28px rgba(8, 26, 51, 0.16), 0 2px 6px rgba(8, 26, 51, 0.08)',
    ...Platform.select({ android: { elevation: 12 } }),
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pill: {
    width: 56,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSelected: {
    backgroundColor: 'rgba(240, 90, 34, 0.12)',
  },
  pillPressed: {
    backgroundColor: 'rgba(10, 31, 60, 0.08)',
  },
});

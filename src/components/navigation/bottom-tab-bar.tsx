import { Image } from 'expo-image';
import { TabList, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, type IconName } from '@/design-system';

/** Material Symbols "home" (filled): the selected Home icon of the reference. */
const HOME_FILLED = require('@/assets/images/nav/home-filled.svg');

/** Height of the bar's row (the bottom safe-area inset is added below it). */
export const TAB_BAR_HEIGHT = 62;
const ICON_SIZE = 24;

/**
 * The bar is docked in the layout (not drawn over the screens), so a scrolling screen only needs
 * its own end spacing: nothing is hidden behind the bar, and the bar handles the safe area.
 */
export function useTabBarInset(extra: number = 0): number {
  return extra;
}

export type BottomTab =
  /** A route of the (tabs) group. */
  | { kind: 'route'; name: string; href: '/'; label: string; icon: IconName }
  /** An item whose screen does not exist yet: shown, never navigates. */
  | { kind: 'pending'; name: string; label: string; icon: IconName };

/**
 * Bottom navigation of the main tabs (design reference "home screen", Design B): a flat white bar
 * docked at the bottom with a light top border, four items in Arabic reading order (first item on
 * the right). Selected: orange filled icon and dark-orange bold label; others: navy outlined icon
 * and label. Items without a screen yet call `onPending` instead of navigating.
 */
export function BottomTabBar({ tabs, onPending }: { tabs: readonly BottomTab[]; onPending: (tab: BottomTab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    // row-reverse puts the first item on the right (Arabic reading order) on every platform.
    <TabList style={[styles.bar, { paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      {tabs.map((tab) =>
        tab.kind === 'route' ? (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
            <RouteItem icon={tab.icon} label={tab.label} />
          </TabTrigger>
        ) : (
          <Pressable
            key={tab.name}
            onPress={() => onPending(tab)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityHint="قريباً"
            accessibilityState={{ selected: false }}
            hitSlop={4}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <ItemContent icon={tab.icon} label={tab.label} selected={false} />
          </Pressable>
        ),
      )}
    </TabList>
  );
}

type RouteItemProps = TabTriggerSlotProps & { icon: IconName; label: string };

function RouteItem({ icon, label, isFocused, ref, ...props }: RouteItemProps) {
  return (
    <Pressable
      {...props}
      // expo-router types this ref as RefAttributes<View>; at runtime it is the host element ref.
      ref={ref as Ref<ComponentRef<typeof Pressable>>}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      hitSlop={4}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      <ItemContent icon={icon} label={label} selected={!!isFocused} />
    </Pressable>
  );
}

function ItemContent({ icon, label, selected }: { icon: IconName; label: string; selected: boolean }) {
  return (
    <>
      <View style={styles.iconBox}>
        {selected && icon === 'home' ? (
          <Image source={HOME_FILLED} style={styles.filledIcon} contentFit="contain" accessible={false} />
        ) : (
          <Icon name={icon} size={ICON_SIZE} color={selected ? 'fieldIcon' : 'textPrimary'} />
        )}
      </View>
      <AppText {...SINGLE_LINE_LABEL} style={[styles.label, selected && styles.labelSelected]}>
        {label}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: '#E8EEF8',
  },
  item: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 2,
  },
  pressed: { opacity: 0.6 },
  iconBox: { width: ICON_SIZE, height: ICON_SIZE, alignItems: 'center', justifyContent: 'center' },
  filledIcon: { width: ICON_SIZE, height: ICON_SIZE },
  label: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 18, color: colors.textPrimary, textAlign: 'center' },
  labelSelected: { fontFamily: fontFamily.arabic[700], color: palette.orange700 },
});

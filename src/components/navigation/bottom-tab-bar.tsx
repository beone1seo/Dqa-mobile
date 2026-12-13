import { Image } from 'expo-image';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentRef, Ref } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, type IconName } from '@/design-system';

/** Material Symbols "home" (filled): the selected Home icon of the reference. */
const HOME_FILLED = require('@/assets/images/nav/home-filled.svg');

/** Height of the floating bar. */
export const TAB_BAR_HEIGHT = 64;
const ICON_SIZE = 24;
/** Gap between the bar and the screen sides, and its bottom gap when there is no safe-area inset. */
const EDGE_GAP = 16;
/** Widest the bar gets (tablets, landscape): centered beyond that. */
const MAX_WIDTH = 520;

/** Distance of the bar from the bottom: above the home indicator / navigation bar, or EDGE_GAP. */
function tabBarBottom(bottomInset: number): number {
  return bottomInset > 0 ? bottomInset + 6 : EDGE_GAP;
}

/**
 * The bar floats over the screens, which scroll underneath it: a scrolling screen pads its end
 * with this value so its last content can scroll fully above the bar.
 */
export function useTabBarInset(extra: number = 0): number {
  const insets = useSafeAreaInsets();
  return tabBarBottom(insets.bottom) + TAB_BAR_HEIGHT + extra;
}

export type BottomTab =
  /** A route of the (tabs) group. */
  | { kind: 'route'; name: string; href: '/' | '/documents' | '/profile'; label: string; icon: IconName }
  /** An item whose screen does not exist yet: shown, never navigates. */
  | { kind: 'pending'; name: string; label: string; icon: IconName };

/**
 * Floating bottom navigation of the main tabs (Instagram-style): a rounded, softly shadowed white
 * bar centered above the bottom edge and safe area, staying in place while the screen scrolls
 * underneath. Items and icons of the design reference ("home screen", Design B) in Arabic reading
 * order (first item on the right). Selected: orange filled icon and dark-orange bold label; others:
 * navy outlined icon and label. Items without a screen yet call `onPending` instead of navigating.
 */
export function BottomTabBar({ tabs, onPending }: { tabs: readonly BottomTab[]; onPending: (tab: BottomTab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    // The dock spans the width (passes touches through) and centers the bar inside it.
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: tabBarBottom(insets.bottom), left: EDGE_GAP + insets.left, right: EDGE_GAP + insets.right }]}>
      {/*
        Visible items only: the routes themselves are declared directly under <Tabs> (app-tabs).
        row-reverse puts the first item on the right (Arabic reading order) on every platform.
      */}
      <View style={styles.bar} accessibilityRole="tablist">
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
      </View>
    </View>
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
  dock: { position: 'absolute', alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 6,
    backgroundColor: colors.background,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(10, 31, 60, 0.08)',
    boxShadow: '0 10px 28px rgba(8, 26, 51, 0.16), 0 2px 6px rgba(8, 26, 51, 0.08)',
    ...Platform.select({ android: { elevation: 12 } }),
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

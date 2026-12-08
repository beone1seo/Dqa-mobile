import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandLockup } from '@/components/ui/brand-logo';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, pageGutter, palette, radius } from '@/design-system';
import { badgeText } from '@/features/notifications/format';

type HomeHeaderProps = {
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  /** Unread notifications of the signed-in user (0 for guests). */
  unreadCount: number;
};

/**
 * Top bar (reference "home screen"): notification bell on the start side (right in RTL), centred
 * DQA lockup, menu button on the end side (left). Each opens its drawer from its own screen edge.
 */
export const HomeHeader = memo(function HomeHeader({ onOpenMenu, onOpenNotifications, unreadCount }: HomeHeaderProps) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unreadCount ? `الإشعارات، ${unreadCount} غير مقروءة` : 'الإشعارات'}
          hitSlop={6}
          onPress={onOpenNotifications}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}>
          <Icon name="notifications" size={22} color="textPrimary" />
          {unreadCount > 0 && (
            <View style={styles.badge} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <AppText style={styles.badgeText}>{badgeText(unreadCount)}</AppText>
            </View>
          )}
        </Pressable>
      </View>
      <BrandLockup />
      <View style={[styles.side, styles.end]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="فتح القائمة"
          hitSlop={6}
          onPress={onOpenMenu}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}>
          <Icon name="menu" size={22} color="textPrimary" />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    height: 56,
    paddingHorizontal: pageGutter - 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
  },
  side: { width: 44 },
  end: { alignItems: 'flex-end' },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  iconButtonPressed: { backgroundColor: 'rgba(10, 31, 60, 0.1)' },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: palette.orange500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fontFamily.latin[700], fontSize: 9.5, lineHeight: 12, color: colors.textInverse },
});

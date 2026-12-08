import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DirectionView } from '@/components/ui/direction-view';
import { colors } from '@/design-system';

const OPEN_MS = 320;
const CLOSE_MS = 240;
/** Deceleration curve: the panel grows quickly out of the edge, then settles. */
const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const CLOSE_EASING = Easing.bezier(0.4, 0, 1, 1);

type SideDrawerProps = {
  visible: boolean;
  /** Screen edge the panel grows out of. */
  side: 'left' | 'right';
  onClose: () => void;
  accessibilityLabel: string;
  children: ReactNode;
};

/**
 * Full-height panel that grows out of a screen edge (design references 23-26): it slides in from
 * the edge while expanding (scale + corner radius anchored on that edge), over a dimming overlay.
 * Closes with the close control inside, a tap on the overlay, or Android Back; the closing
 * animation plays before it unmounts. Sidebar and notification panel are two independent drawers
 * on opposite edges.
 */
export function SideDrawer({ visible, side, onClose, accessibilityLabel, children }: SideDrawerProps) {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(screenWidth * 0.86, 380);
  const progress = useSharedValue(0);
  const [mounted, setMounted] = useState(visible);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      progress.value = withTiming(1, { duration: OPEN_MS, easing: OPEN_EASING });
    } else {
      progress.value = withTiming(0, { duration: CLOSE_MS, easing: CLOSE_EASING }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [visible, progress]);

  const direction = side === 'left' ? -1 : 1;
  const panelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.25, 1], [0, 1, 1]),
    borderRadius: interpolate(progress.value, [0, 1], [48, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [direction * width * 0.55, 0]) },
      { scaleX: interpolate(progress.value, [0, 1], [0.6, 1]) },
      { scaleY: interpolate(progress.value, [0, 1], [0.94, 1]) },
    ],
  }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="إغلاق" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.panel,
          { width, [side]: 0, paddingTop: insets.top, paddingBottom: insets.bottom, transformOrigin: side === 'left' ? 'left center' : 'right center' },
          panelStyle,
        ]}>
        <DirectionView direction="rtl" style={styles.content}>
          {children}
        </DirectionView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: 'rgba(8, 26, 51, 0.45)' },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: colors.background,
    boxShadow: '0 0 32px rgba(8, 26, 51, 0.25)',
  },
  content: { flex: 1 },
});

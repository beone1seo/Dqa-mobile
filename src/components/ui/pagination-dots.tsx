import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colors, radius } from '@/design-system';

const DOT_SIZE = 8;
const ACTIVE_WIDTH = 26;
const GAP = 7;

export type PaginationDotsProps = {
  count: number;
  activeIndex: number;
  /** Accessible description, e.g. "1 / 3". */
  accessibilityLabel?: string;
};

/**
 * Page indicator. Dots follow the layout direction of their container,
 * so the first page sits on the right in RTL screens.
 */
export const PaginationDots = memo(function PaginationDots({ count, activeIndex, accessibilityLabel }: PaginationDotsProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 1, max: count, now: activeIndex + 1 }}>
      {Array.from({ length: count }, (_, index) => {
        const active = index === activeIndex;
        return (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              {
                width: active ? ACTIVE_WIDTH : DOT_SIZE,
                backgroundColor: active ? colors.indicatorActive : colors.indicatorInactive,
                transitionProperty: ['width', 'backgroundColor'],
                transitionDuration: 250,
                transitionTimingFunction: 'ease-out',
              },
            ]}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GAP,
  },
  dot: {
    height: DOT_SIZE,
    borderRadius: radius.pill,
  },
});

import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, type ColorToken } from '@/design-system';

import { DirectionView } from './direction-view';

export type ScreenProps = {
  children: ReactNode;
  background?: ColorToken;
  /** Layout direction of the screen. DQA content is Arabic-first (RTL). */
  direction?: 'rtl' | 'ltr';
};

/** Full-screen container that applies the background, safe-area insets and layout direction. */
export function Screen({ children, background = 'background', direction = 'rtl' }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <DirectionView
      direction={direction}
      style={[
        styles.root,
        {
          backgroundColor: colors[background],
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      {children}
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

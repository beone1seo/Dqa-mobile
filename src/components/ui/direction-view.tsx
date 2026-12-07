import { View, type ViewProps } from 'react-native';

export type DirectionViewProps = ViewProps & { direction: 'ltr' | 'rtl' };

/** View that sets the layout direction for its subtree (native: Yoga `direction` style). */
export function DirectionView({ direction, style, ...rest }: DirectionViewProps) {
  return <View style={[{ direction }, style]} {...rest} />;
}

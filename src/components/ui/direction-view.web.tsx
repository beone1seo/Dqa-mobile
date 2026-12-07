import { View } from 'react-native';

import type { DirectionViewProps } from './direction-view';

/** Web: react-native-web sets layout direction through the `dir` attribute. */
export function DirectionView({ direction, ...rest }: DirectionViewProps) {
  return <View {...rest} {...({ dir: direction } as object)} />;
}

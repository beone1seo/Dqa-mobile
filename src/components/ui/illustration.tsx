import { Image, type ImageSource } from 'expo-image';
import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { radius } from '@/design-system';

export type IllustrationProps = {
  source: ImageSource | number;
  width: number;
  height: number;
};

/** Decorative artwork rendered at an explicit size (computed by the caller for responsiveness). */
export const Illustration = memo(function Illustration({ source, width, height }: IllustrationProps) {
  return (
    <Image
      source={source}
      style={[styles.image, { width, height }]}
      contentFit="contain"
      accessible={false}
      priority="high"
    />
  );
});

const styles = StyleSheet.create({
  image: {
    borderRadius: radius.lg,
  },
});

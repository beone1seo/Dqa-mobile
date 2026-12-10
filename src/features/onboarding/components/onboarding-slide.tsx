import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Illustration } from '@/components/ui/illustration';
import { fontFamily, pageGutter, spacing } from '@/design-system';

import { ONBOARDING_IMAGE_ASPECT, type OnboardingSlide as Slide } from '../onboarding-slides';

const MAX_CONTENT_WIDTH = 420;
/** Artwork height as a share of the screen height in the approved design (234 / 819). */
const IMAGE_HEIGHT_RATIO = 0.286;

/** Illustration, headline and description of one onboarding page. */
export const OnboardingSlide = memo(function OnboardingSlide({ slide }: { slide: Slide }) {
  const { width, height } = useWindowDimensions();
  const maxWidth = Math.min(width - pageGutter * 2, MAX_CONTENT_WIDTH);
  const imageHeight = Math.min(maxWidth / ONBOARDING_IMAGE_ASPECT, height * IMAGE_HEIGHT_RATIO);
  const imageWidth = imageHeight * ONBOARDING_IMAGE_ASPECT;

  return (
    <View style={styles.container}>
      <Illustration source={slide.image} width={imageWidth} height={imageHeight} />

      <AppText variant="headline" align="center" style={styles.title}>
        {slide.title.map((segment, index) => (
          <AppText
            key={index}
            variant="headline"
            color={segment.accent ? 'textAccent' : 'textPrimary'}
            style={segment.latin && styles.latin}>
            {segment.text}
          </AppText>
        ))}
      </AppText>

      <AppText variant="body" color="textSecondary" align="center" style={styles.body}>
        {slide.body}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  // Title and body span the slide width (text centered): shrink-wrapped Arabic can need a few
  // pixels more than measured on some Android devices and gain a clipped extra line.
  title: {
    alignSelf: 'stretch',
    marginTop: spacing.xxxl,
    writingDirection: 'rtl',
  },
  latin: {
    fontFamily: fontFamily.latin[800],
    letterSpacing: 2,
  },
  body: {
    alignSelf: 'stretch',
    marginTop: spacing.xs,
    writingDirection: 'rtl',
  },
});

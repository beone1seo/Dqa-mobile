import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/ui/brand-logo';
import { TextButton } from '@/components/ui/text-button';
import { pageGutter } from '@/design-system';

type OnboardingHeaderProps = {
  skipLabel: string;
  onSkip: () => void;
};

/** Brand lockup on the start side (right in RTL) and "Skip" on the end side. */
export const OnboardingHeader = memo(function OnboardingHeader({ skipLabel, onSkip }: OnboardingHeaderProps) {
  return (
    <View style={styles.row}>
      <BrandLockup />
      <TextButton label={skipLabel} onPress={onSkip} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    height: 48,
    marginTop: 12,
    paddingHorizontal: pageGutter,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

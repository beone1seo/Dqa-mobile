import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { colors, radius, spacing } from '@/design-system';

import { SOCIAL_CHANNELS } from '../social-links';

/** "تابع دقة على السوشيال ميديا" with the channel icons; TikTok is the last icon. */
export const SocialSection = memo(function SocialSection({ onOpen }: { onOpen: (url: string) => void }) {
  return (
    <View style={styles.section}>
      <AppText variant="captionStrong" align="center">
        تابع دقة على السوشيال ميديا
      </AppText>
      <DirectionView direction="rtl" style={styles.row}>
        {SOCIAL_CHANNELS.map((channel) => {
          const url = channel.url;
          return (
            <Pressable
              key={channel.id}
              accessibilityRole="link"
              accessibilityLabel={channel.label}
              accessibilityState={{ disabled: !url }}
              disabled={!url}
              onPress={url ? () => onOpen(url) : undefined}
              style={({ pressed }) => [styles.circle, pressed && styles.circlePressed]}>
              <Image source={channel.icon} style={styles.icon} contentFit="contain" accessible={false} />
            </Pressable>
          );
        })}
      </DirectionView>
    </View>
  );
});

const styles = StyleSheet.create({
  section: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  circle: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  circlePressed: { backgroundColor: 'rgba(240, 90, 34, 0.12)', borderColor: colors.fieldBorderFocus },
  icon: { width: 20, height: 20 },
});

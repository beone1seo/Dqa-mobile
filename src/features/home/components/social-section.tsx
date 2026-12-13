import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { colors, radius, spacing } from '@/design-system';

import { useContactInfo } from '@/features/services/catalog-store';

import { socialIcon } from '../social-links';

/** "تابع دقة على السوشيال ميديا": the links managed in the Dashboard, in its order (hidden when there are none). */
export const SocialSection = memo(function SocialSection({ onOpen }: { onOpen: (url: string) => void }) {
  const links = useContactInfo().data?.socialLinks ?? [];
  if (!links.length) return <View style={styles.none} />;
  return (
    <View style={styles.section}>
      <AppText variant="captionStrong" align="center">
        تابع دقة على السوشيال ميديا
      </AppText>
      <DirectionView direction="rtl" style={styles.row}>
        {links.map((link) => (
          <Pressable
            key={link.id}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            onPress={() => onOpen(link.url)}
            style={({ pressed }) => [styles.circle, pressed && styles.circlePressed]}>
            <Image source={socialIcon(link.icon)} style={styles.icon} contentFit="contain" accessible={false} />
          </Pressable>
        ))}
      </DirectionView>
    </View>
  );
});

const styles = StyleSheet.create({
  /** Keeps the footer's top space when there are no links. */
  none: { height: spacing.md },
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

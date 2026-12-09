import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandLockup, LogoMark } from '@/components/ui/brand-logo';
import { Icon } from '@/components/ui/icon';
import { colors, pageGutter, radius } from '@/design-system';

/** Back to the previous screen, or Home when the screen was opened directly (deep link). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Top bar of the services screens: back button on the start side (right in RTL). With a `title`
 * (reference 17) the title is centred and the logo mark sits on the end side; without one
 * (references 12, 13) the DQA lockup is centred.
 */
export const ServicesHeader = memo(function ServicesHeader({ title }: { title?: string }) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
      </View>
      {title ? (
        <AppText variant="captionStrong" numberOfLines={1} accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
      ) : (
        <BrandLockup />
      )}
      <View style={[styles.side, styles.end]}>{title ? <LogoMark size={26} tone="dark" /> : null}</View>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    height: 56,
    paddingHorizontal: pageGutter - 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
  },
  side: { width: 44 },
  end: { alignItems: 'flex-end' },
  back: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  pressed: { opacity: 0.6 },
  title: { flex: 1, textAlign: 'center', fontSize: 14.5, lineHeight: 22 },
});

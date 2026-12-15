import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily } from '@/design-system';

const openSearch = () => router.push('/search');

/**
 * Home's search bar: drawn like the app's search field, it opens the full-screen search (with the
 * keyboard up) instead of filtering Home in place.
 */
export const SearchLauncher = memo(function SearchLauncher({ placeholder = 'ابحث عن خدمة أو استشارة…' }: { placeholder?: string }) {
  return (
    <Pressable
      onPress={openSearch}
      accessibilityRole="search"
      accessibilityLabel="ابحث عن خدمة أو استشارة"
      accessibilityHint="يفتح صفحة البحث في خدمات دقة"
      style={({ pressed }) => [styles.field, pressed && styles.pressed]}>
      <Icon name="search" size={18} color="fieldIcon" />
      <AppText numberOfLines={1} style={styles.placeholder}>
        {placeholder}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // Same box as TextField (height, border, radius, padding, icon gap).
  field: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  pressed: { borderColor: colors.fieldBorderFocus },
  placeholder: { flex: 1, fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 20, color: colors.placeholder },
});

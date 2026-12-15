import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, type IconName } from '@/design-system';
import { DOCS } from '@/features/documents/components/document-parts';

import type { MyRequestsSection } from '../navigation';

type Item = { value: MyRequestsSection; label: string; icon: IconName; count?: number | null };

/**
 * The two sections of "طلباتي", side by side: "الطلبات المقدمة" (service requests and document
 * reviews) and "المحادثات والرسائل" (conversations with DQA). The selected one is navy, like the
 * selected filter chips.
 */
export const SectionSwitch = memo(function SectionSwitch({ items, value, onChange }: { items: readonly Item[]; value: MyRequestsSection; onChange: (value: MyRequestsSection) => void }) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {items.map((item) => {
        const selected = item.value === value;
        const label = item.count == null ? item.label : `${item.label} (${item.count})`;
        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && !selected && styles.pressed]}>
            <Icon name={item.icon} size={18} color={selected ? 'textInverse' : 'textPrimary'} />
            <AppText {...SINGLE_LINE_LABEL} style={[styles.label, styles.labelBox, selected && styles.labelSelected]}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: radius.md,
  },
  tabSelected: { backgroundColor: palette.navy700 },
  pressed: { backgroundColor: DOCS.chipMuted },
  labelBox: { flexShrink: 1 },
  label: { fontFamily: fontFamily.arabic[600], fontSize: 13, lineHeight: 20, color: colors.textPrimary },
  labelSelected: { fontFamily: fontFamily.arabic[700], color: colors.textInverse },
});

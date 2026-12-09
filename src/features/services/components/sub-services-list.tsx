import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { spacing } from '@/design-system';

import type { SubService } from '../service-catalog';
import { SubServiceCard } from './sub-service-card';

/** "اختر الخدمة الفرعية" and the sub-service cards (reference 17). */
export function SubServicesList({ items, onOpen }: { items: readonly SubService[]; onOpen: (item: SubService) => void }) {
  return (
    <View style={styles.section}>
      <AppText variant="tagline" accessibilityRole="header" style={styles.heading}>
        اختر الخدمة الفرعية
      </AppText>
      {items.map((item) => (
        <SubServiceCard key={item.slug} item={item} onPress={onOpen} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  heading: { fontSize: 16, lineHeight: 26, alignSelf: 'flex-start' },
});

import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import type { CustomerDocument } from '@/api/documents';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, radius, spacing, type IconName } from '@/design-system';

import type { MenuAnchor } from './document-card';

export type DocumentAction = 'view' | 'download' | 'review' | 'rename' | 'delete';

const ITEMS: { id: DocumentAction; label: string; icon: IconName; danger?: boolean }[] = [
  { id: 'view', label: 'عرض المستند', icon: 'visibility' },
  { id: 'download', label: 'تحميل المستند', icon: 'download' },
  { id: 'review', label: 'إرسال للمراجعة', icon: 'fact_check' },
  { id: 'rename', label: 'إعادة تسمية', icon: 'edit' },
  { id: 'delete', label: 'حذف المستند', icon: 'delete', danger: true },
];

const MENU_WIDTH = 176;
/**
 * While a request using the document is under review, deleting it is locked: the item stays visible
 * with a lock (tapping it explains why) instead of disappearing.
 */
const itemsFor = (document: CustomerDocument) =>
  document.locked ? ITEMS.map((item) => (item.id === 'delete' ? { id: item.id, label: 'الحذف مقفل', icon: 'lock' as IconName } : item)) : ITEMS;

/**
 * Floating actions menu of a document card (reference مستنداتي): opens under the card's "more"
 * button, aligned to its outer edge, or above it near the bottom of the screen.
 */
export function DocumentActionsMenu({
  target,
  onClose,
  onAction,
}: {
  target: { document: CustomerDocument; anchor: MenuAnchor } | null;
  onClose: () => void;
  onAction: (action: DocumentAction, document: CustomerDocument) => void;
}) {
  const window = useWindowDimensions();
  if (!target) return null;
  const { anchor, document } = target;
  const items = itemsFor(document);
  const MENU_HEIGHT = items.length * 44 + 8;
  const below = anchor.y + anchor.height + 6 + MENU_HEIGHT < window.height - 24;
  const top = below ? anchor.y + anchor.height + 6 : Math.max(12, anchor.y - MENU_HEIGHT - 6);
  const left = Math.min(Math.max(12, anchor.x), window.width - MENU_WIDTH - 12);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="إغلاق القائمة" />
      <DirectionView direction="rtl" style={[styles.menu, { top, left }]} accessibilityRole="menu">
        {items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => {
              onClose();
              onAction(item.id, document);
            }}
            accessibilityRole="menuitem"
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <Icon name={item.icon} size={18} color={item.danger ? 'danger' : 'textPrimary'} />
            <AppText {...SINGLE_LINE_LABEL} style={[styles.label, item.danger && styles.danger]}>
              {item.label}
            </AppText>
          </Pressable>
        ))}
      </DirectionView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    paddingVertical: 4,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: '#E3E9F4',
    boxShadow: '0 10px 28px rgba(8, 26, 51, 0.16)',
  },
  item: { height: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md },
  label: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 20, color: colors.textPrimary },
  danger: { color: colors.danger },
  pressed: { backgroundColor: '#F4F6FA' },
});

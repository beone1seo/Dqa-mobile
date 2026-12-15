import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { SideDrawer } from '@/components/overlay/side-drawer';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { BrandLockup } from '@/components/ui/brand-logo';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type ColorToken, type IconName } from '@/design-system';
import { openLegalDocument, useLegalLabels } from '@/features/legal/components/legal-links';
import { pageRoute } from '@/features/pages/page-routes';
import { useMenuPages } from '@/features/pages/use-public-pages';
import { openMyRequests } from '@/features/requests/navigation';
import { servicesNav } from '@/features/services/navigation';

type HomeMenuSheetProps = {
  visible: boolean;
  isGuest: boolean;
  onClose: () => void;
  /** Guest: leave guest mode to reach Login / Register. Signed in: sign out. */
  onSessionAction: () => void;
  /** Signed-in customers: "حذف الحساب" is shown and opens its confirmation screen. */
  canDeleteAccount: boolean;
  onDeleteAccount: () => void;
};

/**
 * Side menu of Home (references 23 signed in / 24 guest): grows out of the left screen edge (the
 * side of the menu button). Header with close, DQA lockup and welcome; the menu entries; the
 * session action pinned at the bottom (logout, or login for guests).
 */
export const HomeMenuSheet = memo(function HomeMenuSheet({ visible, isGuest, onClose, onSessionAction, canDeleteAccount, onDeleteAccount }: HomeMenuSheetProps) {
  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  // Pages added in the Dashboard and marked "show in menus", and the legal documents' titles.
  const menuPages = useMenuPages();
  const legalLabels = useLegalLabels();

  return (
    <SideDrawer visible={visible} side="left" onClose={onClose} accessibilityLabel="القائمة">
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <BrandLockup />
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="إغلاق القائمة" hitSlop={8} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
            <Icon name="close" size={18} color="textPrimary" />
          </Pressable>
        </View>
        <AppText style={styles.welcome}>أهلاً بيك في دقة</AppText>
        <AppText style={styles.subtitle}>دقة للحلول المالية والمراجعة</AppText>
      </View>

      <ScrollView style={styles.items} contentContainerStyle={styles.itemsContent}>
        <MenuRow icon="info" label="من نحن" onPress={run(() => router.push('/about'))} />
        <MenuRow icon="headset_mic" label="تواصل معنا" onPress={run(() => servicesNav.contactOffice())} />
        {/* Requests and conversations live together in "طلباتي" (two sections). */}
        {!isGuest && <MenuRow icon="assignment" label="طلباتي ورسائلي" onPress={run(() => openMyRequests('requests'))} />}
        <MenuRow icon="account_balance_wallet" label="أسعارنا" onPress={run(() => router.push('/pricing'))} />
        <MenuRow icon="calculate" label="الآلة الحاسبة" onPress={run(() => router.push('/calculator'))} />
        {menuPages.map((page) => (
          <MenuRow key={page.key} icon={page.layout === 'legal' ? 'description' : 'info'} label={page.title} onPress={run(() => router.push(pageRoute(page.key)))} />
        ))}
        <MenuRow icon="verified_user" label={legalLabels.privacy} onPress={run(() => openLegalDocument('privacy', 'page'))} />
        <MenuRow icon="description" label={legalLabels.terms} onPress={run(() => openLegalDocument('terms', 'page'))} />
        {/* Trash icon: "person_remove" draws a minus sign that reads as a stray dash next to the label. */}
        {canDeleteAccount && <MenuRow icon="delete" label="حذف الحساب" tone="danger" onPress={run(onDeleteAccount)} />}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={run(onSessionAction)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.session, isGuest ? styles.login : styles.logout, pressed && styles.pressed]}>
          <Icon name={isGuest ? 'login' : 'logout'} size={18} color={isGuest ? 'textPrimary' : 'danger'} />
          <AppText {...SINGLE_LINE_LABEL} style={[styles.sessionText, !isGuest && styles.logoutText]}>
            {isGuest ? 'تسجيل الدخول' : 'تسجيل الخروج'}
          </AppText>
        </Pressable>
      </View>
    </SideDrawer>
  );
});

function MenuRow({ icon, label, tone, onPress }: { icon: IconName; label: string; tone?: 'danger'; onPress: () => void }) {
  const color: ColorToken = tone === 'danger' ? 'danger' : 'textPrimary';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <Icon name={icon} size={20} color={color} />
      <AppText style={[styles.rowLabel, tone === 'danger' && styles.logoutText]}>{label}</AppText>
      <Icon name="chevron_left" size={18} color={tone === 'danger' ? 'danger' : 'textSecondary'} direction="ltr" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: '#EDF0F5', gap: 2 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  welcome: { fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: colors.textPrimary },
  subtitle: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  items: { flex: 1 },
  itemsContent: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, height: 48, paddingHorizontal: spacing.xs, borderRadius: radius.md },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  rowLabel: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, borderTopWidth: 1, borderTopColor: '#EDF0F5' },
  session: { height: 46, borderRadius: radius.md + 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.md },
  login: { backgroundColor: palette.orange400 },
  logout: { backgroundColor: '#FFF1F0', borderWidth: 1, borderColor: '#F3B8B2' },
  sessionText: { fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: colors.textPrimary },
  logoutText: { color: colors.danger },
  pressed: { opacity: 0.7 },
});

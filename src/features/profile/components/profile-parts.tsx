import type { ReactNode } from 'react';
import { useController, type FieldValues } from 'react-hook-form';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import type { User } from '@/api/auth';
import type { FormBinding } from '@/components/form/form-inputs';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { usePushNotifications } from '@/context/push-notifications-context';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';
import { DOCS, TextAction } from '@/features/documents/components/document-parts';

import { ACCOUNT_TYPES, fullNameOf, initialsOf, localPhone } from '../profile-fields';

/** Building blocks of the profile screens (designs dqa_profile_mobile_app.html, dqa_profile.html). */

/** Navy card: initials, name, email, phone and "تعديل". */
export function ProfileHero({ user, onEdit }: { user: User; onEdit: () => void }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroGlow} pointerEvents="none" />
      <View style={styles.avatar} accessible={false}>
        <AppText {...SINGLE_LINE_LABEL} style={styles.avatarText}>
          {initialsOf(user)}
        </AppText>
      </View>
      <View style={styles.heroCopy}>
        <AppText style={styles.heroName} accessibilityRole="header">
          {fullNameOf(user)}
        </AppText>
        <AppText style={styles.heroContact}>{user.email}</AppText>
        <AppText style={styles.heroContact}>{localPhone(user.phone)}</AppText>
      </View>
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel="تعديل البيانات الشخصية" hitSlop={8} style={({ pressed }) => [styles.heroEdit, pressed && styles.pressed]}>
        <Icon name="edit" size={16} color="fieldIcon" />
        <AppText {...SINGLE_LINE_LABEL} style={styles.heroEditText}>
          تعديل
        </AppText>
      </Pressable>
    </View>
  );
}

/** Navy banner of "استكمال البيانات". */
export function ProfileBanner({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroGlow} pointerEvents="none" />
      <View style={styles.avatar}>
        <Icon name={icon} size={28} color="textPrimary" />
      </View>
      <View style={styles.heroCopy}>
        <AppText style={styles.heroName}>{title}</AppText>
        <AppText style={styles.heroText}>{text}</AppText>
      </View>
    </View>
  );
}

export function ProfileCard({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.card}>
      {!!title && (
        <View style={styles.cardHead}>
          <AppText style={styles.cardTitle} accessibilityRole="header">
            {title}
          </AppText>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}

/** Label / value of one detail; `ltr` for emails and numbers. */
export function ProfileRow({ icon, label, value, ltr = false }: { icon?: IconName; label: string; value: string; ltr?: boolean }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      {icon && (
        <View style={styles.rowIcon}>
          <Icon name={icon} size={20} />
        </View>
      )}
      <View style={styles.rowCopy}>
        <AppText style={styles.rowLabel}>{label}</AppText>
        <AppText style={[styles.rowValue, ltr && styles.rowValueLatin]}>{value}</AppText>
      </View>
    </View>
  );
}

/** A row that opens something (chevron at the end). `highlight` = the orange completion prompt. */
export function ProfileLink({ icon, title, text, onPress, highlight = false }: { icon: IconName; title: string; text?: string; onPress: () => void; highlight?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text ? `${title}. ${text}` : title}
      style={({ pressed }) => [highlight ? styles.prompt : styles.row, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, highlight && styles.promptIcon]}>
        <Icon name={icon} size={highlight ? 22 : 20} color={highlight ? 'accentStrong' : 'textPrimary'} />
      </View>
      <View style={styles.rowCopy}>
        <AppText style={styles.linkTitle}>{title}</AppText>
        {!!text && <AppText style={styles.rowLabel}>{text}</AppText>}
      </View>
      <Icon name="chevron_left" size={20} color="textSecondary" direction="ltr" />
    </Pressable>
  );
}

/**
 * "الإشعارات" switch: the same setting as the notification panel (OS permission, this device and
 * the account preference). A permission denied in the system settings can only be changed there.
 */
export function NotificationsSwitch() {
  const push = usePushNotifications();
  const denied = push.permission === 'denied' && !push.unavailable;
  const hint = push.unavailable
    ? 'الإشعارات الخارجية غير متاحة في هذه النسخة من التطبيق.'
    : denied
      ? 'إذن الإشعارات مرفوض من إعدادات الجهاز.'
      : push.accountOff
        ? 'الإشعارات متوقفة لحسابك (على التطبيق والموقع).'
        : null;
  return (
    <View style={styles.switchBlock}>
      <View style={styles.row}>
        <View style={styles.rowIcon}>
          <Icon name="notifications" size={20} />
        </View>
        <View style={styles.rowCopy}>
          <AppText style={styles.linkTitle}>الإشعارات</AppText>
          {!!hint && <AppText style={styles.rowLabel}>{hint}</AppText>}
        </View>
        <Switch
          value={push.enabled}
          onValueChange={(next) => void (next ? push.enable() : push.disable())}
          disabled={push.busy || push.unavailable || denied}
          trackColor={{ true: palette.orange400, false: palette.gray300 }}
          thumbColor={palette.white}
          ios_backgroundColor={palette.gray300}
          accessibilityLabel="الإشعارات"
        />
      </View>
      {denied && <TextAction label="فتح إعدادات الجهاز" onPress={push.openSystemSettings} />}
      {push.notice && (
        <AppText style={[styles.notice, push.notice.tone === 'error' && styles.noticeError]} accessibilityLiveRegion="polite">
          {push.notice.text}
        </AppText>
      )}
    </View>
  );
}

/** "اختر نوع الحساب": two cards, the selected one with the orange border and tint. */
export function FormAccountType<F extends FieldValues>({ control, name }: FormBinding<F>) {
  const { field, fieldState, formState } = useController({ control, name });
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="نوع الحساب">
      <View style={styles.types}>
        {ACCOUNT_TYPES.map((type) => {
          const selected = field.value === type.value;
          return (
            <Pressable
              key={type.value}
              disabled={formState.isSubmitting}
              onPress={() => {
                field.onChange(type.value);
                field.onBlur();
              }}
              accessibilityRole="radio"
              accessibilityLabel={type.label}
              accessibilityState={{ checked: selected, disabled: formState.isSubmitting }}
              style={({ pressed }) => [styles.type, selected && styles.typeSelected, !!fieldState.error && !selected && styles.typeError, pressed && styles.pressed]}>
              <View style={[styles.typeIcon, selected && styles.typeIconSelected]}>
                <Icon name={type.icon} size={24} />
              </View>
              <AppText {...SINGLE_LINE_LABEL} style={styles.typeText}>
                {type.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {!!fieldState.error?.message && (
        <AppText variant="caption" color="danger" style={styles.error} accessibilityLiveRegion="polite">
          {fieldState.error.message}
        </AppText>
      )}
    </View>
  );
}

/** First load: the cards of the profile screen as placeholders. */
export function ProfileSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل بياناتك" style={styles.skeleton}>
      <Skeleton height={104} radius={radius.lg} />
      {[0, 1].map((card) => (
        <View key={card} style={styles.card}>
          <SkeletonText lineHeight={26} width="45%" />
          {[0, 1, 2].map((row) => (
            <View key={row} style={styles.row}>
              <Skeleton width={40} height={40} radius={radius.md} />
              <View style={styles.rowCopy}>
                <SkeletonText lineHeight={18} width="35%" />
                <SkeletonText lineHeight={22} width="65%" />
              </View>
            </View>
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  error: { marginTop: 6 },
  skeleton: { gap: spacing.md },

  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: palette.navy700,
    boxShadow: '0 8px 20px rgba(8, 26, 51, 0.18)',
  },
  heroGlow: { position: 'absolute', left: -40, top: -50, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  avatar: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: palette.orange400 },
  avatarText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30, color: colors.textPrimary },
  heroCopy: { flex: 1, gap: 2 },
  heroName: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textInverse },
  // Latin values start on the reading side (right), like the name above them.
  heroContact: { alignSelf: 'stretch', textAlign: 'right', writingDirection: 'ltr', fontFamily: fontFamily.latin[500], fontSize: 12, lineHeight: 18, color: palette.blue100 },
  heroText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: palette.blue100 },
  heroEdit: {
    alignSelf: 'flex-start',
    minWidth: 78,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroEditText: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 20, color: colors.textInverse },

  card: { gap: spacing.xxs, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  cardTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 24, color: colors.textPrimary },

  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  rowIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.page },
  rowCopy: { flex: 1, gap: 1 },
  rowLabel: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  rowValue: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[600], fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  rowValueLatin: { textAlign: 'right', writingDirection: 'ltr', fontFamily: fontFamily.latin[600], fontSize: 13.5 },
  linkTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[600], fontSize: 14, lineHeight: 22, color: colors.textPrimary },

  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(242, 140, 40, 0.55)',
    backgroundColor: colors.background,
  },
  promptIcon: { backgroundColor: DOCS.peach },

  switchBlock: { alignItems: 'stretch' },
  notice: { fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 19, color: '#1F7A4D' },
  noticeError: { color: colors.danger },

  types: { flexDirection: 'row', gap: spacing.sm },
  type: { flex: 1, alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md, paddingHorizontal: spacing.xs, borderRadius: radius.lg, borderWidth: 2, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  typeSelected: { borderColor: palette.orange400, backgroundColor: '#FFF6F3' },
  typeError: { borderColor: colors.danger },
  typeIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.page },
  typeIconSelected: { backgroundColor: palette.orange400 },
  typeText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 22, color: colors.textPrimary },
});

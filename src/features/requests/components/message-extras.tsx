import { router } from 'expo-router';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import type { Appointment, ReplyDestination } from '@/api/requests';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { destinationHref } from '@/features/notifications/destinations';
import { QST } from '@/features/questionnaire/styles';

/** What a team reply can carry, in requests and in contact conversations alike. */

export const openMap = (url: string) => {
  Linking.openURL(url).catch(() => Alert.alert('تعذر فتح الخريطة', 'حاول مرة أخرى.'));
};

/** Date, time and place of an appointment, with the Google Maps link when the team added one. */
export function AppointmentCard({ appointment, title = 'تفاصيل الموعد' }: { appointment: Appointment | null; title?: string }) {
  if (!appointment) return null;
  const { dateLabel, timeLabel, location, mapUrl } = appointment;
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Icon name="event_available" size={20} color="accentStrong" />
        <AppText style={styles.title}>{title}</AppText>
      </View>
      {[
        ['التاريخ', dateLabel],
        ['الوقت', timeLabel],
        ['المكان', location],
      ].map(([label, value]) => (
        <View key={label} style={styles.row}>
          <AppText style={styles.label}>{label}</AppText>
          <AppText style={styles.value}>{value}</AppText>
        </View>
      ))}
      {!!mapUrl && (
        <Pressable onPress={() => openMap(mapUrl)} accessibilityRole="link" accessibilityLabel="عرض الموقع على الخريطة" style={({ pressed }) => [styles.button, styles.map, pressed && styles.pressed]}>
          <Icon name="map" size={18} color="primaryStrong" />
          <AppText style={styles.buttonText}>عرض الموقع على الخريطة</AppText>
        </Pressable>
      )}
    </View>
  );
}

/** Button to the place the team chose (documents, personal data, a service...); `onPress` when that place is this screen. */
export function DestinationButton({ destination, onPress }: { destination: ReplyDestination | null; onPress?: () => void }) {
  if (!destination) return null;
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(destinationHref(destination)))}
      accessibilityRole="button"
      accessibilityLabel={destination.label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <AppText style={styles.buttonText}>{destination.label}</AppText>
      <Icon name="chevron_left" size={18} color="primaryStrong" direction="ltr" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  card: { alignSelf: 'stretch', gap: spacing.xs, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.orange400, backgroundColor: QST.orangeSoft },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 23, color: palette.navy700 },
  row: { flexDirection: 'row', gap: spacing.sm },
  label: { width: 56, fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  value: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  button: {
    alignSelf: 'stretch',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: palette.orange400,
  },
  map: { borderWidth: 1, borderColor: QST.border, backgroundColor: colors.background },
  buttonText: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: palette.navy700 },
});

import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, radius, spacing } from '@/design-system';

import type { HomeService } from '../home-content';

/** Placeholder cards while the catalogue loads: the size of Home's grid (two rows of two). */
const SKELETON_CARDS = 4;

type ServicesSectionProps = {
  services: readonly HomeService[];
  onOpenService: (id: string) => void;
  onShowAll: () => void;
  /** Loading state of the backend catalogue the cards come from. */
  status?: 'loading' | 'success' | 'error';
  onRetry?: () => void;
};

/** "خدماتنا": heading with "عرض جميع الخدمات", then a two-column grid of service cards. */
export const ServicesSection = memo(function ServicesSection({ services, onOpenService, onShowAll, status = 'success', onRetry }: ServicesSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <AppText variant="tagline" style={styles.title}>
            خدماتنا
          </AppText>
          <AppText variant="caption" color="textSecondary">
            حلول متكاملة لدعم أعمالك وتنظيم التزاماتك.
          </AppText>
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="عرض جميع الخدمات"
          hitSlop={8}
          onPress={onShowAll}
          style={({ pressed }) => [styles.showAll, pressed && styles.pressedText]}>
          <AppText variant="captionStrong" color="accentStrong">
            عرض جميع الخدمات
          </AppText>
          <Icon name="arrow_back" size={14} color="accentStrong" direction="ltr" />
        </Pressable>
      </View>

      {status === 'loading' ? (
        <SkeletonGroup label="جارٍ تحميل الخدمات" style={styles.grid}>
          {Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <View key={index} style={styles.card}>
              <Skeleton width={40} height={40} radius={20} />
              <SkeletonText lineHeight={19} width="80%" lines={2} lastLineWidth="50%" align="center" />
            </View>
          ))}
        </SkeletonGroup>
      ) : status === 'error' ? (
        <View style={styles.errorBox}>
          <AppText variant="caption" color="textSecondary" align="center" style={styles.errorText}>
            تعذر تحميل الخدمات. تحقق من اتصالك بالإنترنت.
          </AppText>
          {onRetry && (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onRetry} style={({ pressed }) => pressed && styles.pressedText}>
              <AppText variant="captionStrong" color="accentStrong">
                إعادة المحاولة
              </AppText>
            </Pressable>
          )}
        </View>
      ) : services.length === 0 ? (
        <AppText variant="body" color="textSecondary" align="center" style={styles.empty}>
          لا توجد خدمات مطابقة لبحثك.
        </AppText>
      ) : (
        <View style={styles.grid}>
          {services.map((service) => (
            <Pressable
              key={service.id}
              accessibilityRole="button"
              accessibilityLabel={service.title}
              onPress={() => onOpenService(service.id)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
              {service.imageUri ? (
                <Image source={{ uri: service.imageUri }} style={styles.image} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
              ) : (
                <View style={styles.iconWrap}>
                  <Icon name={service.icon} size={20} color="accent" />
                </View>
              )}
              <AppText variant="captionStrong" align="center" style={styles.cardTitle}>
                {service.title}
              </AppText>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  headingCopy: { flex: 1, alignItems: 'flex-start', gap: 2 },
  title: { fontSize: 19, lineHeight: 28 },
  showAll: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 6 },
  pressedText: { opacity: 0.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  card: {
    width: '48.5%',
    minHeight: 112,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.05)',
  },
  cardPressed: { backgroundColor: colors.surfaceMuted, borderColor: colors.fieldBorderFocus },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(240, 90, 34, 0.1)',
  },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  cardTitle: { color: colors.textPrimary, lineHeight: 19 },
  empty: { paddingVertical: spacing.lg },
  errorBox: { paddingVertical: spacing.md, alignItems: 'center', gap: spacing.xs },
  /** Full width (centered text), never shrink-wrapped: see AppText. */
  errorText: { alignSelf: 'stretch' },
});

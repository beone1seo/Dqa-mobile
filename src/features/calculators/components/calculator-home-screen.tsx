import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CalculatorPageSummary } from '@/api/calculators';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { PageError } from '@/features/pages/components/page-states';
import { toIconName } from '@/features/services/service-catalog';
import { servicesNav } from '@/features/services/navigation';

import { useCalculatorsIndex } from '../use-calculators';
import { BORDER, NAVY_TINT, ORANGE_TINT, PAGE_BACKGROUND, ScreenHeader } from './calculator-parts';

/** Tool names listed on a page's card; the rest are counted. */
const TOOLS_SHOWN = 3;

function PageCard({ page }: { page: CalculatorPageSummary }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/calculator/[page]', params: { page: page.key } })}
      accessibilityRole="button"
      accessibilityLabel={page.title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.cardIcon}>
        <Icon name={toIconName(page.icon)} size={24} color="accentStrong" />
      </View>
      <View style={styles.cardCopy}>
        <AppText style={styles.cardTitle}>{page.title}</AppText>
        {!!page.description && <AppText style={styles.cardText}>{page.description}</AppText>}
        {/* One tool per line (a single " • "-joined paragraph of long names was hard to read). */}
        {page.tools.length > 0 && (
          <View style={styles.toolList}>
            {page.tools.slice(0, TOOLS_SHOWN).map((tool) => (
              <View key={tool.key} style={styles.toolRow}>
                <View style={styles.toolDot} />
                <AppText numberOfLines={1} style={styles.cardTools}>
                  {tool.title}
                </AppText>
              </View>
            ))}
            {page.tools.length > TOOLS_SHOWN && <AppText style={styles.cardMore}>{`و${page.tools.length - TOOLS_SHOWN} أخرى`}</AppText>}
          </View>
        )}
      </View>
      <Icon name="arrow_back" size={20} color="textSecondary" direction="ltr" />
    </Pressable>
  );
}

/**
 * "الآلة الحاسبة": intro and one card per page (الحاسبات الضريبية / المستشار المالي / المراجع),
 * from GET /api/calculators (Dashboard: "إدارة الآلة الحاسبة"). Open to guests.
 */
export function CalculatorHomeScreen() {
  const insets = useSafeAreaInsets();
  const { status, data, refreshing, error, retry, refresh } = useCalculatorsIndex();
  const settings = data?.settings;

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title={settings?.title || 'الآلة الحاسبة'} top={insets.top} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={data ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}
        showsVerticalScrollIndicator={false}>
        {status === 'loading' && !data ? (
          <SkeletonGroup label="جارٍ تحميل الآلة الحاسبة" style={styles.column}>
            <Skeleton height={150} radius={radius.lg} />
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} height={110} radius={radius.lg} />
            ))}
          </SkeletonGroup>
        ) : status === 'error' && !data ? (
          <View style={styles.column}>
            <PageError message={error} onRetry={retry} />
          </View>
        ) : settings ? (
          <View style={styles.column}>
            <View style={styles.intro}>
              <AppText style={styles.introTitle} accessibilityRole="header">
                {settings.title}
              </AppText>
              {!!settings.intro && <AppText style={styles.introText}>{settings.intro}</AppText>}
              {!!settings.disclaimer && (
                <View style={styles.note}>
                  <Icon name="info" size={18} color="fieldIcon" />
                  <AppText style={styles.noteText}>{settings.disclaimer}</AppText>
                </View>
              )}
            </View>
            {data?.pages.length ? (
              data.pages.map((page) => <PageCard key={page.key} page={page} />)
            ) : (
              <AppText style={styles.empty}>لا توجد حاسبات متاحة حالياً.</AppText>
            )}
            <Button label="تواصل مع مكتب دقة" variant="accent" icon="headset_mic" onPress={() => servicesNav.contactOffice({ topic: 'consultation' })} />
          </View>
        ) : null}
      </ScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PAGE_BACKGROUND },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.md },
  pressed: { opacity: 0.75 },

  intro: { backgroundColor: palette.navy700, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  introTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 30, color: '#FFFFFF' },
  introText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 22, color: NAVY_TINT },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  noteText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 20, color: 'rgba(255,255,255,0.95)' },

  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER, padding: spacing.md },
  cardIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE_TINT },
  cardCopy: { flex: 1, gap: 3 },
  cardTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 15.5, lineHeight: 24, color: colors.textPrimary },
  cardText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary },
  toolList: { alignSelf: 'stretch', gap: 2, marginTop: 2 },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: palette.orange700 },
  cardTools: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 19, color: palette.orange700 },
  cardMore: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  empty: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary, paddingVertical: spacing.lg },
});

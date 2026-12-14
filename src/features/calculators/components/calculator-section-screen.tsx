import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CalculatorPageKey, CalculatorTool } from '@/api/calculators';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { PageError } from '@/features/pages/components/page-states';
import { toIconName } from '@/features/services/service-catalog';
import { servicesNav } from '@/features/services/navigation';

import { useCalculatorPage } from '../use-calculators';
import { BORDER, ORANGE_TINT, PAGE_BACKGROUND, ScreenHeader } from './calculator-parts';
import { CalculatorToolCard } from './calculator-tools';

export const CALCULATOR_PAGE_KEYS: readonly CalculatorPageKey[] = ['tax', 'advisor', 'references'];
export const isCalculatorPageKey = (value: unknown): value is CalculatorPageKey => typeof value === 'string' && (CALCULATOR_PAGE_KEYS as readonly string[]).includes(value);

/**
 * "المستشار المالي": the situation question, then one advisor at a time, picked from chips (five
 * long forms one under the other would be a very long screen).
 */
function AdvisorPage({ tools }: { tools: CalculatorTool[] }) {
  const situation = tools.filter((tool) => tool.kind !== 'advisor');
  const advisors = tools.filter((tool) => tool.kind === 'advisor');
  const [selected, setSelected] = useState<string | null>(null);
  const current = advisors.find((tool) => tool.key === selected) ?? advisors[0];

  return (
    <>
      {situation.map((tool) => (
        <CalculatorToolCard key={tool.key} tool={tool} heading={tool.kind === 'situation' ? tool.texts.heading : undefined} />
      ))}
      {advisors.length > 1 && (
        <View style={styles.chips} accessibilityRole="tablist">
          {advisors.map((tool) => {
            const active = tool.key === current?.key;
            return (
              <Pressable
                key={tool.key}
                onPress={() => setSelected(tool.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}>
                <Icon name={toIconName(tool.icon)} size={16} color={active ? 'textInverse' : 'textPrimary'} />
                <AppText {...SINGLE_LINE_LABEL} style={[styles.chipText, active && styles.chipTextActive]}>
                  {tool.title}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
      {current ? <CalculatorToolCard key={current.key} tool={current} /> : null}
    </>
  );
}

/** "الحاسبات الضريبية" / "المستشار المالي" / "المراجع المالية والضريبية" (GET /api/calculators/pages/:key). */
export function CalculatorSectionScreen({ pageKey }: { pageKey: CalculatorPageKey }) {
  const insets = useSafeAreaInsets();
  const { status, data, refreshing, error, errorStatus, retry, refresh } = useCalculatorPage(pageKey);

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title={data?.page.title ?? 'الآلة الحاسبة'} top={insets.top} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={data ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {status === 'loading' && !data ? (
          <SkeletonGroup label="جارٍ تحميل الصفحة" style={styles.column}>
            <Skeleton height={90} radius={radius.lg} />
            {[0, 1].map((index) => (
              <Skeleton key={index} height={240} radius={radius.lg} />
            ))}
          </SkeletonGroup>
        ) : status === 'error' && !data ? (
          <View style={styles.column}>
            {errorStatus === 404 ? (
              <View style={styles.missing}>
                <Icon name="info" size={28} color="textSecondary" />
                <AppText style={styles.missingText}>هذه الصفحة غير متاحة حالياً.</AppText>
                <Button label="كل الحاسبات" variant="secondary" onPress={() => router.replace('/calculator')} />
              </View>
            ) : (
              <PageError message={error} onRetry={retry} />
            )}
          </View>
        ) : data ? (
          <View style={styles.column}>
            <View style={styles.pageHead}>
              <View style={styles.pageIcon}>
                <Icon name={toIconName(data.page.icon)} size={22} color="accentStrong" />
              </View>
              <View style={styles.pageCopy}>
                <AppText style={styles.pageTitle} accessibilityRole="header">
                  {data.page.title}
                </AppText>
                {!!data.page.description && <AppText style={styles.pageText}>{data.page.description}</AppText>}
              </View>
            </View>
            {pageKey === 'advisor' ? <AdvisorPage tools={data.tools} /> : data.tools.map((tool) => <CalculatorToolCard key={tool.key} tool={tool} />)}
            {!!data.settings.disclaimer && <AppText style={styles.disclaimer}>{data.settings.disclaimer}</AppText>}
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

  pageHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, backgroundColor: palette.navy700, borderRadius: radius.lg, padding: spacing.md },
  pageIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE_TINT },
  pageCopy: { flex: 1, gap: 2 },
  pageTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: '#FFFFFF' },
  pageText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 12.5, lineHeight: 20, color: '#D6E3FF' },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipActive: { backgroundColor: palette.navy700, borderColor: palette.navy700 },
  chipText: { fontFamily: fontFamily.arabic[700], fontSize: 12.5, lineHeight: 19, color: colors.textPrimary },
  chipTextActive: { color: '#FFFFFF' },

  disclaimer: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  missing: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER },
  missingText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 22, color: colors.textSecondary },
});

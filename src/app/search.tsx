import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ServiceNode } from '@/api/catalog';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, pageGutter, palette, radius, spacing } from '@/design-system';
import { useRecentSearches } from '@/features/search/recent-searches';
import { buildSearchIndex, searchServices, type SearchEntry } from '@/features/search/service-search';
import { useServiceTree } from '@/features/services/catalog-store';
import { ServiceVisual } from '@/features/services/components/service-visual';
import { servicesNav } from '@/features/services/navigation';

const BORDER = '#E3E9F4';
const PAGE = '#F4F6FA';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Opens a search result: a main service's screen, or a sub-service (its details or questions). */
function openEntry(entry: Pick<SearchEntry, 'path'>) {
  const [serviceId, ...rest] = entry.path;
  if (!serviceId) return;
  if (rest.length) servicesNav.openSubService(serviceId, rest);
  else servicesNav.openService(serviceId);
}

/**
 * Full-screen search of the services (opened from Home's search bar): the field is focused on
 * arrival and results update while typing. It searches the live backend catalogue
 * (GET /api/catalog/services, shared with the services screens) at every depth, by title,
 * keywords, subtitle, category, parent services and description, Arabic-insensitively.
 *
 *  - empty field: recent searches (this device) and the main services to browse;
 *  - loading (first load only): result-shaped placeholders; error: message and retry;
 *  - results: count, then one row per service with its place in the catalogue; a tap opens it;
 *  - no results: what was searched and ways forward (all services, contact).
 */
export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const catalogue = useServiceTree();
  const recent = useRecentSearches();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);

  const index = useMemo(() => buildSearchIndex(catalogue.data ?? []), [catalogue.data]);
  const results = useMemo(() => searchServices(index, deferred), [index, deferred]);
  const typing = query.trim().length > 0;

  const open = useCallback(
    (entry: SearchEntry) => {
      recent.add(query);
      Keyboard.dismiss();
      openEntry(entry);
    },
    [recent, query],
  );

  let body;
  if (!catalogue.data && catalogue.status === 'loading') {
    body = <ResultsSkeleton />;
  } else if (!catalogue.data) {
    body = (
      <View style={styles.state}>
        <View style={styles.stateIcon}>
          <Icon name="error" size={26} color="danger" />
        </View>
        <AppText style={styles.stateTitle}>تعذر تحميل الخدمات</AppText>
        <AppText style={styles.stateText}>{catalogue.error ?? 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.'}</AppText>
        <View style={styles.stateActions}>
          <Button label="إعادة المحاولة" variant="secondary" icon="refresh" onPress={catalogue.retry} />
        </View>
      </View>
    );
  } else if (!typing) {
    body = (
      <Suggestions
        recent={recent.items}
        services={catalogue.data}
        onPickRecent={setQuery}
        onRemoveRecent={recent.remove}
        onClearRecent={recent.clear}
        bottom={insets.bottom}
      />
    );
  } else if (!results.length) {
    body = (
      <ScrollView contentContainerStyle={[styles.stateScroll, { paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
        <View style={styles.state}>
          <View style={styles.stateIcon}>
            <Icon name="search" size={26} color="textSecondary" />
          </View>
          <AppText style={styles.stateTitle}>{`لا توجد نتائج لـ «${query.trim()}»`}</AppText>
          <AppText style={styles.stateText}>جرّب كلمة أخرى أو اسم الخدمة بشكل مختلف، أو تصفح كل خدمات دقة.</AppText>
          <View style={styles.stateActions}>
            <Button label="تصفح كل الخدمات" variant="accent" icon="business_center" onPress={servicesNav.openAll} />
            <Button label="تواصل مع فريق دقة" variant="secondary" icon="headset_mic" onPress={() => servicesNav.contactOffice()} />
          </View>
        </View>
      </ScrollView>
    );
  } else {
    body = (
      <FlatList
        data={results}
        keyExtractor={(entry) => entry.path.join('/')}
        renderItem={({ item }) => <ResultRow entry={item} onPress={open} />}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.xl }]}
        ListHeaderComponent={<AppText style={styles.count}>{results.length === 1 ? 'نتيجة واحدة' : `${results.length} نتيجة`}</AppText>}
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={styles.bar}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={8} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
        <View style={styles.field}>
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث عن خدمة أو استشارة…"
            accessibilityLabel="ابحث عن خدمة أو استشارة"
            autoFocus
            maxLength={80}
            onSubmitEditing={() => recent.add(query)}
            endAccessory={
              typing ? (
                <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="مسح البحث" hitSlop={10}>
                  <Icon name="close" size={18} color="textSecondary" />
                </Pressable>
              ) : undefined
            }
          />
        </View>
      </View>
      <View style={styles.body}>{body}</View>
    </DirectionView>
  );
}

/** Empty field: recent searches and the main services. */
function Suggestions({
  recent,
  services,
  onPickRecent,
  onRemoveRecent,
  onClearRecent,
  bottom,
}: {
  recent: string[];
  services: readonly ServiceNode[];
  onPickRecent: (query: string) => void;
  onRemoveRecent: (query: string) => void;
  onClearRecent: () => void;
  bottom: number;
}) {
  return (
    <ScrollView contentContainerStyle={[styles.list, { paddingBottom: bottom + spacing.xl }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {recent.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText style={styles.sectionTitle}>عمليات البحث الأخيرة</AppText>
            <Pressable onPress={onClearRecent} accessibilityRole="button" hitSlop={8}>
              <AppText {...SINGLE_LINE_LABEL} style={styles.sectionAction}>
                مسح الكل
              </AppText>
            </Pressable>
          </View>
          <View style={styles.card}>
            {recent.map((item, index) => (
              <View key={item} style={[styles.recentRow, index > 0 && styles.rowDivider]}>
                <Pressable onPress={() => onPickRecent(item)} accessibilityRole="button" accessibilityLabel={`البحث عن ${item}`} style={({ pressed }) => [styles.recentMain, pressed && styles.pressed]}>
                  <Icon name="history" size={18} color="textSecondary" />
                  <AppText numberOfLines={1} style={styles.recentText}>
                    {item}
                  </AppText>
                </Pressable>
                <Pressable onPress={() => onRemoveRecent(item)} accessibilityRole="button" accessibilityLabel={`حذف ${item} من عمليات البحث الأخيرة`} hitSlop={8}>
                  <Icon name="close" size={16} color="textSecondary" />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {services.length > 0 && (
        <View style={styles.section}>
          <AppText style={styles.sectionTitle}>تصفح حسب الخدمة</AppText>
          <View style={styles.card}>
            {services.map((service, index) => (
              <Pressable
                key={service.slug}
                onPress={() => openEntry({ path: [service.slug] })}
                accessibilityRole="button"
                accessibilityLabel={service.title}
                style={({ pressed }) => [styles.browseRow, index > 0 && styles.rowDivider, pressed && styles.pressed]}>
                <View style={styles.tileSmall}>
                  <ServiceVisual node={service} size={18} />
                </View>
                <AppText numberOfLines={2} style={styles.browseText}>
                  {service.title}
                </AppText>
                <Icon name="chevron_left" size={18} color="textSecondary" direction="ltr" />
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

/** One matching service: its picture, title, place in the catalogue and short description. */
function ResultRow({ entry, onPress }: { entry: SearchEntry; onPress: (entry: SearchEntry) => void }) {
  const { node, trail } = entry;
  return (
    <Pressable
      onPress={() => onPress(entry)}
      accessibilityRole="button"
      accessibilityLabel={trail.length ? `${node.title}، ضمن ${trail.join('، ')}` : node.title}
      style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
      <View style={styles.tile}>
        <ServiceVisual node={node} size={22} />
      </View>
      <View style={styles.resultCopy}>
        <AppText style={styles.resultTitle}>{node.title}</AppText>
        {trail.length > 0 && (
          <AppText numberOfLines={1} style={styles.resultTrail}>
            {trail.join(' ‹ ')}
          </AppText>
        )}
        {!!node.subtitle && (
          <AppText numberOfLines={2} style={styles.resultText}>
            {node.subtitle}
          </AppText>
        )}
        {node.hasQuestionnaire && (
          <View style={styles.tag}>
            <Icon name="assignment" size={13} color="accentStrong" />
            <AppText {...SINGLE_LINE_LABEL} style={styles.tagText}>
              اطلب الخدمة بأسئلة سريعة
            </AppText>
          </View>
        )}
      </View>
      <Icon name="chevron_left" size={20} color="textSecondary" direction="ltr" />
    </Pressable>
  );
}

function ResultsSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الخدمات" style={styles.list}>
      {[0, 1, 2, 3, 4].map((key) => (
        <View key={key} style={[styles.result, styles.skeletonRow]}>
          <Skeleton width={48} height={48} radius={radius.md} />
          <View style={styles.resultCopy}>
            <SkeletonText lineHeight={22} width="60%" />
            <SkeletonText lineHeight={18} width="40%" />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: pageGutter - 4,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    backgroundColor: colors.background,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  field: { flex: 1 },
  body: { flex: 1, backgroundColor: PAGE },
  pressed: { opacity: 0.6 },

  list: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.sm },
  separator: { height: spacing.sm },
  count: { fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 19, color: colors.textSecondary, marginBottom: spacing.sm },

  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: colors.background,
  },
  skeletonRow: { marginBottom: spacing.sm },
  tile: { width: 48, height: 48, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1E6' },
  resultCopy: { flex: 1, gap: 2 },
  resultTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: colors.textPrimary },
  resultTrail: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: palette.orange700 },
  resultText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  tagText: { fontFamily: fontFamily.arabic[600], fontSize: 11.5, lineHeight: 17, color: palette.orange700 },

  section: { gap: spacing.xs, marginBottom: spacing.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  sectionAction: { fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 19, color: colors.danger },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER, backgroundColor: colors.background, overflow: 'hidden' },
  rowDivider: { borderTopWidth: 1, borderTopColor: BORDER },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm },
  recentMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 46 },
  recentText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  browseRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 54, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  tileSmall: { width: 36, height: 36, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1E6' },
  browseText: { flex: 1, fontFamily: fontFamily.arabic[600], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },

  stateScroll: { flexGrow: 1 },
  state: { alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl },
  stateIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted, marginBottom: spacing.xs },
  stateTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textPrimary },
  stateText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  stateActions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
});

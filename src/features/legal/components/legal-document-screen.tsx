import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, type IconName } from '@/design-system';

import { LEGAL_DOCUMENTS, type LegalDocumentId, type LegalPresentation, type LegalSection } from '../legal';

/** Design references س1-س2 (privacy) and ش1-ش2 (terms). */
const HEADER_ICONS: Record<LegalDocumentId, IconName> = { terms: 'description', privacy: 'verified_user' };
const MARKERS: Record<NonNullable<LegalSection['marker']>, IconName> = { circle: 'radio_button_unchecked', check: 'check_circle' };
/** Page background and card border sampled from the references. */
const PAGE_BACKGROUND = '#F4F6FA';
const CARD_BORDER = '#E6EBF3';

/**
 * Back from a document:
 *  - modal (opened from Register): dismiss onto the Register screen, still mounted with its state;
 *    if there is nothing under it (e.g. opened by a deep link), open Register;
 *  - page: the previous screen, or Home when there is none.
 */
function goBack(presentation: LegalPresentation) {
  if (router.canGoBack()) router.back();
  else router.replace(presentation === 'modal' ? '/register' : '/');
}

/** Distance below the top of the scroll view at which a section counts as "being read". */
const READING_LINE = 80;

type SectionProps = {
  section: LegalSection;
  index: number;
  active: boolean;
  onMeasure: (index: number, y: number) => void;
  onSelect: (index: number) => void;
};

function Section({ section, index, active, onMeasure, onSelect }: SectionProps) {
  const number = index + 1;
  return (
    <Pressable
      onLayout={(event) => onMeasure(index, event.nativeEvent.layout.y)}
      onPress={() => onSelect(index)}
      accessibilityState={{ selected: active }}
      style={[styles.card, active && styles.cardHighlight]}>
      <AppText style={styles.sectionTitle} accessibilityRole="header">
        {number}. {section.title}
      </AppText>
      {!!section.body && <AppText style={styles.sectionBody}>{section.body}</AppText>}
      {section.items && section.marker && (
        <View style={styles.list}>
          {section.items.map((item) => (
            <View key={item} style={styles.listItem}>
              <View style={styles.marker}>
                <Icon name={MARKERS[section.marker!]} size={15} color="fieldIcon" />
              </View>
              <AppText style={[styles.sectionBody, styles.listText]}>{item}</AppText>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

/**
 * Exactly one active (orange) section: the one under the reading line while scrolling, the last one
 * at the bottom of the document. A tapped section becomes active, scrolls to the top and stays
 * active until the user scrolls by hand again.
 */
function useActiveSection(count: number) {
  const [active, setActive] = useState(0);
  const offsets = useRef<number[]>([]);
  const columnY = useRef(0);
  const held = useRef(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (held.current) return;
      const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
      const y = contentOffset.y;
      let next = 0;
      if (y + layoutMeasurement.height >= contentSize.height - 4) next = count - 1;
      else {
        const line = y + READING_LINE - columnY.current;
        for (let i = 0; i < count; i += 1) if ((offsets.current[i] ?? Infinity) <= line) next = i;
      }
      setActive((current) => (current === next ? current : next));
    },
    [count],
  );

  const select = useCallback((index: number) => {
    held.current = true;
    setActive(index);
    const top = offsets.current[index];
    if (top !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, columnY.current + top - 12), animated: true });
  }, []);

  const release = useCallback(() => {
    held.current = false;
  }, []);
  const onColumnLayout = useCallback((event: LayoutChangeEvent) => {
    columnY.current = event.nativeEvent.layout.y;
  }, []);
  const measure = useCallback((index: number, y: number) => {
    offsets.current[index] = y;
  }, []);

  return { active, scrollRef, onScroll, select, release, onColumnLayout, measure };
}

/**
 * Terms of Use / Privacy Policy screen. The text is shared with the website (legal-documents.json);
 * the layout reproduces the approved mobile designs: white header (back button, title, DQA mark),
 * navy document card, then one white card per numbered section, scrolling vertically.
 */
export function LegalDocumentScreen({ documentId, presentation = 'page' }: { documentId: LegalDocumentId; presentation?: LegalPresentation }) {
  const isModal = presentation === 'modal';
  const insets = useSafeAreaInsets();
  const doc = LEGAL_DOCUMENTS[documentId];
  // An iOS modal is a page sheet that already starts below the status bar.
  const headerTop = isModal && Platform.OS === 'ios' ? 14 : insets.top + 10;
  const { active, scrollRef, onScroll, select, release, onColumnLayout, measure } = useActiveSection(doc.sections.length);

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: headerTop }]}>
        <Pressable
          onPress={() => goBack(presentation)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={isModal ? 'إغلاق والعودة إلى إنشاء الحساب' : 'رجوع'}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          {/* Modal: close (X). Page: arrow pointing to the start side (right) of the RTL screen. */}
          {isModal ? <Icon name="close" size={18} /> : <Icon name="arrow_forward" size={18} direction="ltr" />}
        </Pressable>
        <View style={styles.headerTitle}>
          <AppText style={styles.headerTitleText} numberOfLines={2} accessibilityRole="header">
            {doc.title}
          </AppText>
          <LogoMark size={26} tone="dark" />
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onScrollBeginDrag={release}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.column} onLayout={onColumnLayout}>
          <View style={styles.banner}>
            <View style={styles.bannerText}>
              <AppText style={styles.bannerTitle}>{doc.title}</AppText>
              <AppText style={styles.bannerUpdated}>آخر تحديث: {doc.lastUpdated}</AppText>
            </View>
            <View style={styles.bannerIcon}>
              <Icon name={HEADER_ICONS[documentId]} size={18} color="accent" />
            </View>
          </View>

          {doc.sections.map((section, index) => (
            <Section
              key={section.title}
              section={section}
              index={index}
              active={index === active}
              onMeasure={measure}
              onSelect={select}
            />
          ))}
        </View>
      </ScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PAGE_BACKGROUND,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: CARD_BORDER,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PAGE_BACKGROUND,
  },
  pressed: {
    opacity: 0.6,
  },
  headerTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitleText: {
    flexShrink: 1,
    fontFamily: fontFamily.arabic[700],
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 36,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  /** Full width on phones; a centered column on tablets. */
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: colors.primary,
    marginBottom: 2,
  },
  bannerText: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontFamily: fontFamily.arabic[700],
    fontSize: 16,
    lineHeight: 24,
    color: colors.textInverse,
  },
  bannerUpdated: {
    fontFamily: fontFamily.arabic[400],
    fontSize: 12,
    lineHeight: 18,
    color: colors.textInverse,
    opacity: 0.85,
  },
  bannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    backgroundColor: colors.background,
    gap: 6,
  },
  cardHighlight: {
    borderWidth: 1.5,
    borderColor: palette.orange400,
  },
  sectionTitle: {
    fontFamily: fontFamily.arabic[700],
    fontSize: 14,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  sectionBody: {
    fontFamily: fontFamily.arabic[400],
    fontSize: 13,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  list: {
    gap: 6,
    marginTop: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  marker: {
    paddingTop: 3,
  },
  listText: {
    flex: 1,
  },
});

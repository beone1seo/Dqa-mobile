import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, type IconName } from '@/design-system';

import { LEGAL_DOCUMENTS, type LegalDocumentId, type LegalSection } from '../legal';

/** Design references س1-س2 (privacy) and ش1-ش2 (terms). */
const HEADER_ICONS: Record<LegalDocumentId, IconName> = { terms: 'description', privacy: 'verified_user' };
const MARKERS: Record<NonNullable<LegalSection['marker']>, IconName> = { circle: 'radio_button_unchecked', check: 'check_circle' };
/** Page background and card border sampled from the references. */
const PAGE_BACKGROUND = '#F4F6FA';
const CARD_BORDER = '#E6EBF3';

/** Back: to the previous screen (e.g. registration, with everything typed kept), else to the app. */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function Section({ section, number }: { section: LegalSection; number: number }) {
  return (
    <View style={[styles.card, section.highlight && styles.cardHighlight]}>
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
    </View>
  );
}

/**
 * Terms of Use / Privacy Policy screen. The text is shared with the website (legal-documents.json);
 * the layout reproduces the approved mobile designs: white header (back button, title, DQA mark),
 * navy document card, then one white card per numbered section, scrolling vertically.
 */
export function LegalDocumentScreen({ documentId }: { documentId: LegalDocumentId }) {
  const insets = useSafeAreaInsets();
  const doc = LEGAL_DOCUMENTS[documentId];

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="رجوع" style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          {/* Arrow pointing to the start side (right) of the RTL screen. */}
          <Icon name="arrow_forward" size={18} direction="ltr" />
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
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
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
            <Section key={section.title} section={section} number={index + 1} />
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

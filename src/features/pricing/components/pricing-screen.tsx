import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PricingItem, PricingSection, PricingSettings } from '@/api/pricing';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { PageError } from '@/features/pages/components/page-states';
import { toIconName } from '@/features/services/service-catalog';
import { servicesNav } from '@/features/services/navigation';

import { formatPrice, usePricing } from '../use-pricing';

const PAGE_BACKGROUND = palette.gray50;
const BORDER = 'rgba(214, 227, 255, 0.7)';
const NAVY_TINT = '#D6E3FF';
const ORANGE_TINT = '#FFEDE8';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Navy intro card: chips, heading, intro and the note box. */
function Intro({ settings }: { settings: PricingSettings }) {
  return (
    <View style={styles.intro}>
      {!!(settings.badge || settings.tagline) && (
        <View style={styles.chips}>
          {!!settings.badge && (
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>{settings.badge}</AppText>
            </View>
          )}
          {!!settings.tagline && (
            <View style={styles.tagline}>
              <AppText style={styles.taglineText}>{settings.tagline}</AppText>
            </View>
          )}
        </View>
      )}
      {!!settings.heading && (
        <AppText style={styles.introTitle} accessibilityRole="header">
          {settings.heading}
        </AppText>
      )}
      {!!settings.intro && <AppText style={styles.introText}>{settings.intro}</AppText>}
      {!!settings.note && (
        <View style={styles.note}>
          <Icon name="info" size={18} color="fieldIcon" />
          <AppText style={styles.noteText}>{settings.note}</AppText>
        </View>
      )}
    </View>
  );
}

/** Right above the price tables, always visible: the prices are minimum fees, not final ones. */
function MinimumFeesNotice() {
  return (
    <View style={styles.minimum}>
      <Icon name="info" size={20} color="accentStrong" />
      <View style={styles.minimumCopy}>
        <AppText style={styles.minimumLabel}>الحد الأدنى للأتعاب</AppText>
        <AppText style={styles.minimumText}>الأسعار الموضحة تمثل الحد الأدنى للأتعاب، وليست أسعارًا ثابتة أو نهائية.</AppText>
      </View>
    </View>
  );
}

/** One row of a "list" section: name on the start side, price on the end side. */
function Row({ item, currency, last }: { item: PricingItem; currency: string; last: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={styles.rowCopy}>
        <AppText style={styles.rowTitle}>{item.title}</AppText>
        {!!item.note && <AppText style={styles.rowNote}>{item.note}</AppText>}
      </View>
      <AppText style={styles.rowPrice}>{[formatPrice(item.amount, currency), item.period].filter(Boolean).join(' ')}</AppText>
    </View>
  );
}

/** One package card of a "cards" section; a badge highlights it. */
function Card({ item, currency }: { item: PricingItem; currency: string }) {
  return (
    <View style={[styles.card, !!item.badge && styles.cardFeatured]}>
      {!!item.badge && (
        <View style={styles.cardBadge}>
          <AppText style={styles.cardBadgeText}>{item.badge}</AppText>
        </View>
      )}
      <AppText style={styles.cardTitle}>{item.title}</AppText>
      {!!item.note && <AppText style={styles.rowNote}>{item.note}</AppText>}
      <AppText style={styles.cardPrice}>{formatPrice(item.amount, currency)}</AppText>
      {!!item.period && <AppText style={styles.cardPeriod}>{item.period}</AppText>}
    </View>
  );
}

/** A collapsible section (header: icon tile, title, chevron). */
function Section({ section, currency, open, onToggle }: { section: PricingSection; currency: string; open: boolean; onToggle: () => void }) {
  const orange = section.tone === 'orange';
  return (
    <View style={styles.section}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={section.title}
        style={({ pressed }) => [styles.sectionHead, pressed && styles.pressed]}>
        <View style={[styles.sectionIcon, { backgroundColor: orange ? ORANGE_TINT : NAVY_TINT }]}>
          <Icon name={toIconName(section.icon)} size={20} color={orange ? 'accentStrong' : 'textPrimary'} />
        </View>
        <AppText style={styles.sectionTitle}>{section.title}</AppText>
        {/* The icon set has no expand_less: the chevron is turned when open. */}
        <View style={open ? styles.chevronOpen : undefined}>
          <Icon name="expand_more" size={22} color="textPrimary" />
        </View>
      </Pressable>
      {open && (
        <View style={[styles.sectionBody, section.layout === 'cards' && styles.cardsBody]}>
          {section.items.map((item, index) =>
            section.layout === 'cards' ? (
              <Card key={item.id} item={item} currency={currency} />
            ) : (
              <Row key={item.id} item={item} currency={currency} last={index === section.items.length - 1} />
            ),
          )}
        </View>
      )}
    </View>
  );
}

function PricingSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الأسعار" style={styles.column}>
      <Skeleton height={190} radius={radius.lg} />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} height={index < 2 ? 160 : 64} radius={radius.lg} />
      ))}
    </SkeletonGroup>
  );
}

/**
 * "أسعارنا" (design reference dqa_pricing.html): header (back, title, DQA mark), navy intro card,
 * collapsible price sections (rows or package cards) and the "اطلب عرض سعر" call to action (the
 * office contact form, like the services' booking action). Everything comes from GET /api/pricing,
 * managed in the Dashboard's "إدارة الأسعار"; reloaded on focus and by pull to refresh.
 */
export function PricingScreen() {
  const insets = useSafeAreaInsets();
  const { status, pricing, refreshing, error, retry, refresh } = usePricing();
  /** Sections opened / closed by the user; all are closed to start with. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const settings = pricing?.settings;
  const sections = pricing?.sections ?? [];
  const isOpen = (section: PricingSection) => toggled[section.id] ?? false;

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
        <AppText style={styles.headerTitle} {...SINGLE_LINE_LABEL} accessibilityRole="header">
          أسعارنا
        </AppText>
        <View style={styles.headerEnd}>
          <LogoMark size={24} tone="dark" />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={
          pricing ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined
        }
        showsVerticalScrollIndicator={false}>
        {status === 'loading' && !pricing ? (
          <PricingSkeleton />
        ) : status === 'error' && !pricing ? (
          <View style={styles.column}>
            <PageError message={error} onRetry={retry} />
          </View>
        ) : settings ? (
          <View style={styles.column}>
            <Intro settings={settings} />
            {sections.length > 0 && <MinimumFeesNotice />}
            {sections.length === 0 ? (
              <AppText style={styles.empty}>لا توجد أسعار منشورة حاليًا. تواصل مع فريق دقة لمعرفة تكلفة الخدمة المناسبة لك.</AppText>
            ) : (
              sections.map((section) => (
                <Section
                  key={section.id}
                  section={section}
                  currency={settings.currency}
                  open={isOpen(section)}
                  onToggle={() => setToggled((current) => ({ ...current, [section.id]: !isOpen(section) }))}
                />
              ))
            )}
            {!!(settings.ctaTitle || settings.ctaLabel) && (
              <View style={styles.cta}>
                {!!settings.ctaTitle && <AppText style={styles.ctaTitle}>{settings.ctaTitle}</AppText>}
                {!!settings.ctaText && <AppText style={styles.ctaText}>{settings.ctaText}</AppText>}
                {!!settings.ctaLabel && (
                  <View style={styles.ctaAction}>
                    <Button label={settings.ctaLabel} variant="accent" icon="request_quote" onPress={() => servicesNav.contactOffice({ topic: 'quote' })} />
                  </View>
                )}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PAGE_BACKGROUND },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: PAGE_BACKGROUND },
  pressed: { opacity: 0.7 },
  headerTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: colors.textPrimary, textAlign: 'center' },
  headerEnd: { width: 36, alignItems: 'flex-end', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  /** Full width on phones; a centered column on tablets. */
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.md },

  intro: { backgroundColor: palette.navy700, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  badge: { backgroundColor: palette.orange400, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 17, color: palette.navy700 },
  tagline: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  taglineText: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 17, color: '#FFFFFF' },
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

  minimum: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(240, 90, 34, 0.35)',
    backgroundColor: ORANGE_TINT,
  },
  minimumCopy: { flex: 1, gap: 2 },
  minimumLabel: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: palette.orange700 },
  minimumText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 21, color: colors.textPrimary },

  section: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 14, minHeight: 56 },
  sectionIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  sectionBody: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, borderTopWidth: 1, borderTopColor: 'rgba(214, 227, 255, 0.5)' },
  cardsBody: { paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(214, 227, 255, 0.6)' },
  rowCopy: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 20, color: colors.textPrimary },
  rowNote: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  rowPrice: { flexShrink: 0, maxWidth: '48%', fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 20, color: colors.textPrimary, textAlign: 'left' },

  card: { backgroundColor: PAGE_BACKGROUND, borderRadius: radius.md, borderWidth: 1, borderColor: BORDER, padding: spacing.md, gap: 4 },
  cardFeatured: { borderWidth: 2, borderColor: palette.orange500 },
  cardBadge: { alignSelf: 'flex-start', backgroundColor: ORANGE_TINT, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, marginBottom: 4 },
  cardBadgeText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 17, color: palette.orange700 },
  cardTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 22, color: colors.textPrimary },
  cardPrice: { marginTop: 4, fontFamily: fontFamily.arabic[700], fontSize: 18, lineHeight: 28, color: colors.textPrimary },
  cardPeriod: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 17, color: colors.textSecondary },

  empty: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary, paddingVertical: spacing.lg },

  cta: { backgroundColor: palette.navy700, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs, alignItems: 'center' },
  ctaTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 27, color: '#FFFFFF' },
  ctaText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 21, color: NAVY_TINT },
  ctaAction: { alignSelf: 'stretch', marginTop: spacing.sm },
});

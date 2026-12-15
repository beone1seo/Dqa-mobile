import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ContentSection, SpotlightTarget } from '@/api/pages';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';

import { ContentBlocks, pageImageUri, TextParagraphs, toPageIcon } from './content-blocks';

/** Colors of the "من نحن" design reference (dqa_about_us.html). */
const ORANGE = palette.orange400;
const ORANGE_TINT = '#FFEDE8';
const NAVY = palette.navy700;
const NAVY_TINT = palette.blue100;
const CARD_BORDER = 'rgba(214, 227, 255, 0.8)';

type Hero = Extract<ContentSection, { type: 'hero' }>;
type Content = Extract<ContentSection, { type: 'content' }>;
type Features = Extract<ContentSection, { type: 'features' }>;
type Spotlight = Extract<ContentSection, { type: 'spotlight' }>;

/**
 * Bundled picture of the hero when its Dashboard image is missing or cannot be loaded (the uploaded
 * file of production's "من نحن" answered 404 on 2026-12-15, leaving an empty frame).
 */
const HERO_FALLBACK = require('@/assets/images/onboarding/onboarding-services.webp');

function HeroSection({ section }: { section: Hero }) {
  const uri = pageImageUri(section.image?.url);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const image = uri && uri !== failedUri ? { uri } : HERO_FALLBACK;
  return (
    <View style={styles.hero}>
      {!!section.badge && (
        <View style={styles.badge}>
          <Icon name="verified" size={13} color="primaryStrong" />
          <AppText style={styles.badgeText}>{section.badge}</AppText>
        </View>
      )}
      <AppText style={styles.heroTitle} accessibilityRole="header">
        {section.title}
      </AppText>
      <TextParagraphs text={section.subtitle} style={styles.heroSubtitle} gap={4} />
      <View style={styles.heroImage}>
        <Image
          source={image}
          style={styles.fill}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUri(uri)}
          accessible={!!section.image?.alt}
          accessibilityLabel={section.image?.alt || undefined}
          accessibilityIgnoresInvertColors
        />
      </View>
    </View>
  );
}

function ContentCard({ section }: { section: Content }) {
  return (
    <View style={[styles.card, section.highlight && styles.cardHighlight]}>
      <View style={styles.cardHeader}>
        {!!section.icon && (
          <View style={styles.iconTile}>
            <Icon name={toPageIcon(section.icon)} size={20} color="fieldIcon" />
          </View>
        )}
        <AppText style={styles.cardTitle} accessibilityRole="header">
          {section.title}
        </AppText>
      </View>
      <ContentBlocks blocks={section.blocks} variant="page" />
    </View>
  );
}

function FeaturesSection({ section }: { section: Features }) {
  const items = Array.isArray(section.items) ? section.items.filter((item) => item && typeof item === 'object') : [];
  return (
    <View style={styles.features}>
      {!!section.title && (
        <AppText style={styles.sectionTitle} accessibilityRole="header">
          {section.title}
        </AppText>
      )}
      {items.map((item, index) => {
        const navy = item.tone === 'navy';
        return (
          <View key={item.id ?? index} style={[styles.card, styles.featureCard]}>
            <View style={[styles.featureTile, { backgroundColor: navy ? NAVY_TINT : ORANGE_TINT }]}>
              <Icon name={toPageIcon(item.icon)} size={20} color={navy ? 'primaryStrong' : 'fieldIcon'} />
            </View>
            <View style={styles.featureCopy}>
              <AppText style={styles.cardTitle}>
                {index + 1}. {item.title}
              </AppText>
              <TextParagraphs text={item.text} style={styles.bodyText} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function SpotlightSection({ section, onAction }: { section: Spotlight; onAction: (target: SpotlightTarget) => void }) {
  const cta = section.cta?.label ? section.cta : null;
  return (
    <View style={styles.spotlight}>
      {!!section.badge && <AppText style={styles.eyebrow}>{section.badge}</AppText>}
      <View style={styles.person}>
        <View style={styles.personIcon}>
          <Icon name={toPageIcon(section.icon, 'verified')} size={24} color="primaryStrong" />
        </View>
        <View style={styles.personCopy}>
          <AppText style={styles.personName}>{section.title}</AppText>
          <TextParagraphs text={section.subtitle} style={styles.personSubtitle} gap={4} />
        </View>
      </View>
      {!!section.footnote && (
        <View style={styles.footnote}>
          <TextParagraphs text={section.footnote} style={styles.footnoteText} />
        </View>
      )}
      {cta && (
        <Pressable
          onPress={() => onAction(cta.target)}
          accessibilityRole="button"
          accessibilityLabel={cta.label}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
          <AppText {...SINGLE_LINE_LABEL} style={styles.ctaLabel}>
            {cta.label}
          </AppText>
          <Icon name="arrow_back" size={18} color="primaryStrong" direction="ltr" />
        </Pressable>
      )}
    </View>
  );
}

/**
 * One section of the "من نحن" page, by type. Types this app version does not know are skipped.
 */
export function AboutSection({ section, onAction }: { section: ContentSection; onAction: (target: SpotlightTarget) => void }) {
  switch (section?.type) {
    case 'hero':
      return <HeroSection section={section} />;
    case 'content':
      return <ContentCard section={section} />;
    case 'features':
      return <FeaturesSection section={section} />;
    case 'spotlight':
      return <SpotlightSection section={section} onAction={onAction} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  pressed: { opacity: 0.85 },
  // hero
  hero: { backgroundColor: NAVY, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, overflow: 'hidden' },
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: ORANGE,
  },
  badgeText: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 12, lineHeight: 18, color: NAVY },
  heroTitle: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 22, lineHeight: 34, color: colors.textInverse },
  heroSubtitle: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 23, color: NAVY_TINT },
  heroImage: {
    height: 160,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    marginTop: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  // content cards
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    padding: spacing.md,
    gap: 10,
  },
  cardHighlight: { borderColor: ORANGE, borderWidth: 1.5 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconTile: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE_TINT },
  cardTitle: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textPrimary },
  bodyText: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 24, color: colors.textSecondary },
  // features
  features: { gap: spacing.sm },
  sectionTitle: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 22, lineHeight: 34, color: colors.textPrimary },
  featureCard: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  featureTile: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  featureCopy: { flex: 1, gap: 4 },
  // spotlight
  spotlight: { backgroundColor: NAVY, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  eyebrow: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 12, lineHeight: 18, color: ORANGE },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  personIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE },
  personCopy: { flex: 1, gap: 2 },
  personName: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textInverse },
  personSubtitle: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 20, color: NAVY_TINT },
  footnote: { borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.15)', paddingTop: spacing.sm },
  footnoteText: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 24, color: 'rgba(255, 255, 255, 0.9)' },
  cta: {
    minHeight: 44,
    borderRadius: radius.sm,
    backgroundColor: ORANGE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  ctaLabel: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: NAVY },
});


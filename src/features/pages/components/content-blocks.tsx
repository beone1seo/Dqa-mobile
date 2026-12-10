import { Image } from 'expo-image';
import { Fragment } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import type { ContentBlock } from '@/api/pages';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, ICON_GLYPHS, palette, radius, spacing, type IconName } from '@/design-system';
import { serviceImageUri } from '@/features/services/components/service-visual';

/** Icon names come from the backend: anything this app version cannot draw falls back to 'info'. */
export function toPageIcon(name: string | null | undefined, fallback: IconName = 'info'): IconName {
  return name && Object.prototype.hasOwnProperty.call(ICON_GLYPHS, name) ? (name as IconName) : fallback;
}

/** Page images: absolute https URLs as-is, backend `/uploads/...` paths served by the API host. */
export const pageImageUri = serviceImageUri;

/** Plain text split on blank lines into paragraphs (single line breaks stay inside a paragraph). */
export function splitParagraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Paragraphs of one plain-text field. Text always wraps inside the available width (flexShrink,
 * no fixed heights), long unbroken words included.
 */
export function TextParagraphs({ text, style, gap = 8 }: { text: string | null | undefined; style: StyleProp<TextStyle>; gap?: number }) {
  const parts = splitParagraphs(text);
  if (!parts.length) return null;
  return (
    <View style={[styles.stack, { gap }]}>
      {parts.map((part, index) => (
        <AppText key={index} style={[styles.text, style]}>
          {part}
        </AppText>
      ))}
    </View>
  );
}

export type BlocksVariant = 'legal' | 'page';

const LIST_MARKERS: Record<'bullet' | 'check', IconName> = { bullet: 'radio_button_unchecked', check: 'check_circle' };

type BlockProps = { block: ContentBlock; variant: BlocksVariant; first: boolean };

function Block({ block, variant, first }: BlockProps) {
  const v = VARIANTS[variant];
  switch (block.type) {
    case 'paragraph':
      return <TextParagraphs text={block.text} style={[v.paragraph, first && v.firstParagraph]} />;
    case 'heading':
      return block.text ? (
        <AppText style={[styles.text, v.heading]} accessibilityRole="header">
          {block.text}
        </AppText>
      ) : null;
    case 'list': {
      const items = (block.items ?? []).filter((item) => typeof item === 'string' && item.trim());
      if (!items.length) return null;
      return (
        <View style={styles.list}>
          {items.map((item, index) => (
            <View key={index} style={styles.listItem}>
              {block.style === 'number' ? (
                <AppText style={[v.paragraph, styles.number]}>{index + 1}.</AppText>
              ) : (
                <View style={styles.marker}>
                  <Icon name={LIST_MARKERS[block.style === 'check' ? 'check' : 'bullet']} size={15} color="fieldIcon" />
                </View>
              )}
              <AppText style={[styles.text, v.paragraph, styles.listText]}>{item}</AppText>
            </View>
          ))}
        </View>
      );
    }
    case 'image': {
      const uri = pageImageUri(block.url);
      if (!uri) return null;
      return (
        <View style={styles.figure}>
          <Image
            source={{ uri }}
            style={styles.image}
            contentFit="cover"
            transition={150}
            accessible={!!block.alt}
            accessibilityLabel={block.alt || undefined}
            accessibilityIgnoresInvertColors
          />
          {!!block.caption && <AppText style={[styles.text, styles.caption]}>{block.caption}</AppText>}
        </View>
      );
    }
    case 'note':
      return block.text ? (
        <View style={styles.note}>
          <Icon name="info" size={18} color="fieldIcon" />
          <View style={styles.noteBody}>
            <TextParagraphs text={block.text} style={[v.paragraph, styles.noteText]} />
          </View>
        </View>
      ) : null;
    default:
      // A block type this app version does not know: skipped.
      return null;
  }
}

/**
 * Body of a content section: paragraphs, headings, lists (bullet / check / number), images and
 * note callouts, in the order published. Unknown block types are skipped.
 *  - 'legal': Terms / Privacy cards (13px body, as in their approved designs),
 *  - 'page':  "من نحن" cards (14px body, first paragraph darker).
 */
export function ContentBlocks({ blocks, variant }: { blocks: readonly ContentBlock[] | null | undefined; variant: BlocksVariant }) {
  if (!Array.isArray(blocks) || !blocks.length) return null;
  const firstParagraph = blocks.findIndex((block) => block?.type === 'paragraph');
  return (
    <View style={[styles.stack, { gap: BLOCK_GAP[variant] }]}>
      {blocks.map((block, index) =>
        block && typeof block === 'object' ? (
          <Fragment key={block.id ?? index}>
            <Block block={block} variant={variant} first={index === firstParagraph} />
          </Fragment>
        ) : null,
      )}
    </View>
  );
}

const VARIANTS = {
  legal: StyleSheet.create({
    paragraph: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 22, color: colors.textSecondary },
    firstParagraph: {},
    heading: { fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 22, color: colors.textPrimary },
  }),
  page: StyleSheet.create({
    paragraph: { fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 24, color: colors.textSecondary },
    /** First paragraph of a card: darker, as in the "من نحن" design. */
    firstParagraph: { color: '#263238' },
    heading: { fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 24, color: colors.textPrimary },
  }),
} as const;

/** Space between the blocks of one section. */
const BLOCK_GAP: Record<BlocksVariant, number> = { legal: 6, page: 10 };

const styles = StyleSheet.create({
  stack: { alignSelf: 'stretch' },
  text: { flexShrink: 1 },
  list: { gap: 6 },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  marker: { paddingTop: 3 },
  number: { color: palette.orange400, fontFamily: fontFamily.arabic[700] },
  listText: { flex: 1 },
  figure: { gap: 6 },
  image: { width: '100%', height: 160, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  caption: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 18, color: colors.placeholder, textAlign: 'center' },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: '#FFF4EC',
    borderWidth: 1,
    borderColor: '#FBD9BF',
  },
  noteBody: { flex: 1 },
  noteText: { color: colors.textPrimary },
});

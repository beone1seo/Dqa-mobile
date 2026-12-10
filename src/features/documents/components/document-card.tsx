import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { CustomerDocument, DocumentRequestLink } from '@/api/documents';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, radius, spacing } from '@/design-system';

import { categoryMeta, formatFileSize, formatUploadDate } from '../documents-meta';
import { DOCS } from './document-parts';

export type MenuAnchor = { x: number; y: number; width: number; height: number };

/**
 * Document card (reference 34): category icon on a tinted circle (start side), name, category
 * tag with "PDF • 1.2 MB", upload date, and the "more" button (end side) opening the actions menu.
 */
export const DocumentCard = memo(function DocumentCard({
  document,
  onMore,
  onOpenRequest,
}: {
  document: CustomerDocument;
  onMore: (document: CustomerDocument, anchor: MenuAnchor) => void;
  /** Opens a review request this document is attached to. */
  onOpenRequest?: (request: DocumentRequestLink) => void;
}) {
  const meta = categoryMeta(document.category);
  const more = useRef<View>(null);
  const openMenu = () => more.current?.measureInWindow((x, y, width, height) => onMore(document, { x, y, width, height }));

  return (
    <View style={styles.card}>
      <View style={[styles.icon, { backgroundColor: meta.tint === 'blue' ? DOCS.sky : DOCS.peach }]}>
        <Icon name={meta.icon} size={22} color={meta.tint === 'blue' ? 'textPrimary' : 'accentStrong'} />
      </View>
      <View style={styles.copy}>
        <AppText numberOfLines={2} style={styles.name}>
          {document.name}
        </AppText>
        <View style={styles.metaRow}>
          <View style={styles.tag}>
            <AppText {...SINGLE_LINE_LABEL} style={styles.tagText}>
              {meta.label}
            </AppText>
          </View>
          <AppText {...SINGLE_LINE_LABEL} style={styles.fileMeta}>
            {`${document.fileType} • ${formatFileSize(document.size)}`}
          </AppText>
        </View>
        <View style={styles.dateRow}>
          <Icon name="calendar_today" size={13} color="textSecondary" />
          <AppText {...SINGLE_LINE_LABEL} style={styles.date}>
            {formatUploadDate(document.uploadedAt)}
          </AppText>
        </View>
        {document.requests?.map((request) => (
          <Pressable
            key={request.id}
            onPress={() => onOpenRequest?.(request)}
            disabled={!onOpenRequest}
            accessibilityRole="link"
            accessibilityLabel={`مرفق بطلب ${request.number}، ${request.statusLabel}`}
            style={({ pressed }) => [styles.request, pressed && styles.pressed]}>
            <Icon name={request.locksDeletion ? 'lock' : 'fact_check'} size={13} color="accentStrong" />
            <AppText {...SINGLE_LINE_LABEL} style={styles.requestText}>
              {`مرفق بطلب ${request.number} · ${request.statusLabel}`}
            </AppText>
          </Pressable>
        ))}
      </View>
      <View ref={more} collapsable={false}>
        <Pressable
          onPress={openMenu}
          accessibilityRole="button"
          accessibilityLabel={`خيارات "${document.name}"`}
          hitSlop={8}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <Icon name="more_vert" size={20} color="textPrimary" />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 3 },
  name: { fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  tag: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 6, backgroundColor: DOCS.chipMuted },
  tagText: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textPrimary },
  // Latin, letter-spaced (reference "PDF • 1.2 MB"), always left-to-right.
  fileMeta: { fontFamily: fontFamily.mono[500], fontSize: 11.5, lineHeight: 18, letterSpacing: 1, color: colors.textSecondary, writingDirection: 'ltr' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  date: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  more: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: DOCS.chipMuted },
  pressed: { opacity: 0.7 },
  request: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: DOCS.peach },
  requestText: { flexShrink: 1, fontFamily: fontFamily.arabic[600], fontSize: 11.5, lineHeight: 18, color: colors.accentStrong },
});

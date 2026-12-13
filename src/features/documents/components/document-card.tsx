import { memo, useRef, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { CustomerDocument, DocumentRequestLink } from '@/api/documents';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';

import { categoryMeta, formatFileSize, formatUploadDate } from '../documents-meta';
import type { DocumentAction } from './document-actions-menu';
import { DOCS } from './document-parts';

export type MenuAnchor = { x: number; y: number; width: number; height: number };

type DocumentCardProps = {
  document: CustomerDocument;
  /** Being saved to the device. */
  downloading: boolean;
  onAction: (action: DocumentAction, document: CustomerDocument) => void;
  /** Other actions (rename, send for review). */
  onMore: (document: CustomerDocument, anchor: MenuAnchor) => void;
  onOpenRequest: (request: DocumentRequestLink) => void;
};

/**
 * Document card, as on the website: file icon, name, category tag with "PDF • 1.2 MB", upload
 * date, the request it is attached to, then view / download / delete (a lock while a request under
 * review uses it: tapping it explains why) and the "more" menu.
 */
export const DocumentCard = memo(function DocumentCard({ document, downloading, onAction, onMore, onOpenRequest }: DocumentCardProps) {
  const pdf = document.extension === 'pdf';
  const more = useRef<ComponentRef<typeof View>>(null);
  const openMenu = () => more.current?.measureInWindow((x, y, width, height) => onMore(document, { x, y, width, height }));

  return (
    <View style={styles.card}>
      <View style={styles.main}>
        <View style={[styles.icon, { backgroundColor: pdf ? DOCS.peach : palette.blue100 }]}>
          <Icon name={pdf ? 'picture_as_pdf' : 'image'} size={24} color={pdf ? 'accentStrong' : 'primaryStrong'} />
        </View>
        <View style={styles.copy}>
          <AppText numberOfLines={2} style={styles.name}>
            {document.name}
          </AppText>
          <View style={styles.metaRow}>
            <View style={styles.tag}>
              <AppText {...SINGLE_LINE_LABEL} style={styles.tagText}>
                {document.categoryLabel || categoryMeta(document.category).label}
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
              onPress={() => onOpenRequest(request)}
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
      </View>
      <View style={styles.actions}>
        <IconAction icon="visibility" label={`عرض ${document.name}`} onPress={() => onAction('view', document)} />
        <IconAction icon="download" label={`تحميل ${document.name}`} busy={downloading} onPress={() => onAction('download', document)} />
        <IconAction
          danger
          icon={document.locked ? 'lock' : 'delete'}
          label={document.locked ? `${document.name}: لا يمكن حذفه أثناء المراجعة` : `حذف ${document.name}`}
          onPress={() => onAction('delete', document)}
        />
        <View ref={more} collapsable={false}>
          <IconAction icon="more_vert" label={`خيارات "${document.name}"`} onPress={openMenu} />
        </View>
      </View>
    </View>
  );
});

type IconActionProps = { icon: IconName; label: string; onPress: () => void; danger?: boolean; busy?: boolean };

function IconAction({ icon, label, onPress, danger = false, busy = false }: IconActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      hitSlop={3}
      style={({ pressed }) => [styles.action, danger && styles.actionDanger, pressed && styles.pressed]}>
      {busy ? <ActivityIndicator size="small" color={colors.accent} /> : <Icon name={icon} size={18} color={danger ? 'danger' : 'primaryStrong'} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: DOCS.cardBorder,
    backgroundColor: colors.background,
    boxShadow: '0 2px 8px rgba(8, 26, 51, 0.04)',
  },
  main: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 3 },
  name: { fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 23, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  tag: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 6, backgroundColor: DOCS.chipMuted },
  tagText: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textPrimary },
  // Latin, letter-spaced (reference "PDF • 1.2 MB"), always left-to-right.
  fileMeta: { fontFamily: fontFamily.mono[500], fontSize: 11.5, lineHeight: 18, letterSpacing: 1, color: colors.textSecondary, writingDirection: 'ltr' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  date: { fontFamily: fontFamily.arabic[500], fontSize: 11.5, lineHeight: 18, color: colors.textSecondary },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
  action: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  actionDanger: { borderColor: '#F5D5D2', backgroundColor: '#FFF7F6' },
  pressed: { opacity: 0.7 },
  request: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: DOCS.peach },
  requestText: { flexShrink: 1, fontFamily: fontFamily.arabic[600], fontSize: 11.5, lineHeight: 18, color: colors.accentStrong },
});

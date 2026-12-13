import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServiceMessage } from '@/api/catalog';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, fontFamily, palette, radius, spacing, type ColorToken, type IconName } from '@/design-system';

import { QST } from '../styles';

type Look = { icon: IconName; background: string; border: string; iconColor: ColorToken; dark?: boolean };

const INFO: Look = { icon: 'info', background: QST.gray, border: QST.border, iconColor: 'primaryStrong' };
const LOOKS: Record<string, Look> = {
  result: { icon: 'recommend', background: palette.navy700, border: palette.navy700, iconColor: 'fieldIcon', dark: true },
  help: { icon: 'support_agent', background: palette.navy700, border: palette.navy700, iconColor: 'fieldIcon', dark: true },
  warning: { icon: 'warning', background: QST.orangeSoft, border: palette.orange400, iconColor: 'accentStrong' },
  legal: { icon: 'gavel', background: QST.gray, border: QST.border, iconColor: 'primaryStrong' },
  duration: { icon: 'schedule', background: colors.background, border: QST.border, iconColor: 'fieldIcon' },
};

/** Message boxes of a questionnaire: under a chosen answer, above the questions, on the result. */
export const MessageBlocks = memo(function MessageBlocks({ blocks, live = false }: { blocks: readonly ServiceMessage[]; live?: boolean }) {
  if (!blocks.length) return null;
  return (
    <View style={styles.list} accessibilityLiveRegion={live ? 'polite' : 'none'}>
      {blocks.map((block, index) => {
        const look = LOOKS[block.tone] ?? INFO;
        return (
          <View key={index} style={[styles.block, { backgroundColor: look.background, borderColor: look.border }]}>
            <Icon name={look.icon} size={20} color={look.iconColor} />
            <View style={styles.copy}>
              {!!block.title && <AppText style={[styles.title, look.dark && styles.titleDark]}>{block.title}</AppText>}
              {!!block.text && <AppText style={[styles.text, look.dark && styles.textDark]}>{block.text}</AppText>}
              {block.items.map((item, itemIndex) => (
                <View key={itemIndex} style={styles.item}>
                  <View style={styles.bullet} />
                  <AppText style={[styles.text, styles.itemText, look.dark && styles.textDark]}>{item}</AppText>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  block: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: 14, borderRadius: radius.lg, borderWidth: 1 },
  copy: { flex: 1, gap: 4 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 23, color: palette.navy700 },
  titleDark: { color: colors.textInverse },
  text: { fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 22, color: colors.textPrimary },
  textDark: { color: palette.blue100 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: palette.orange400 },
  itemText: { flex: 1 },
});

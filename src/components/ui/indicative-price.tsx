import { StyleSheet, View } from 'react-native';

import type { IndicativePrice as Price } from '@/api/catalog';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors, radius, spacing } from '@/design-system';

const DISCLAIMER = 'سعر تقريبي للاسترشاد، وقد يختلف السعر النهائي حسب تفاصيل حالتك.';

type IndicativePriceProps = {
  price?: Price | null;
  /** `card` = compact block under a sub-service; `panel` = the questionnaire's final step. */
  variant?: 'card' | 'panel';
  /** Shows the price list item's title (what the price is for). */
  showLabel?: boolean;
};

/**
 * "السعر الاسترشادي" as the backend returned it (same data as the website). Nothing is rendered
 * without a real price: no placeholder, no zero, no bundled fallback.
 */
export function IndicativePrice({ price, variant = 'card', showLabel = false }: IndicativePriceProps) {
  if (!price || !(Number(price.amount) > 0)) return null;
  const amount = Number(price.amount).toLocaleString('ar-EG');
  const panel = variant === 'panel';
  return (
    <View style={[styles.box, panel && styles.panel]} accessible accessibilityLabel={`السعر الاسترشادي ${amount} ${price.currency}${price.period ? ` ${price.period}` : ''}`}>
      <View style={styles.titleRow}>
        <Icon name="sell" size={14} color="accentStrong" />
        <AppText variant="captionStrong" color="accentStrong" style={styles.grow}>
          السعر الاسترشادي
        </AppText>
      </View>
      <AppText variant="captionStrong" style={[styles.value, panel && styles.valuePanel, styles.stretch]}>
        {amount} {price.currency}
        {price.period ? ` / ${price.period}` : ''}
      </AppText>
      {showLabel && !!price.label && (
        <AppText variant="caption" color="textSecondary" style={styles.stretch}>
          {price.label}
        </AppText>
      )}
      {panel && !!price.note && (
        <AppText variant="caption" color="textSecondary" style={styles.stretch}>
          {price.note}
        </AppText>
      )}
      <AppText variant="caption" color="textSecondary" style={[styles.disclaimer, styles.stretch]}>
        {DISCLAIMER}
      </AppText>
    </View>
  );
}

/** "7٬500 جنيه مصري / شهريًا" */
export const priceText = (price: Price) => `${Number(price.amount).toLocaleString('ar-EG')} ${price.currency}${price.period ? ` / ${price.period}` : ''}`;

/**
 * Price of one chosen questionnaire answer (backend-resolved from "أسعارنا", same data as the
 * website). Labelled "سعر هذا الاختيار" so it is never mistaken for the service's overall
 * "السعر الاسترشادي".
 */
export function AnswerPrice({ price }: { price?: Price | null }) {
  if (!price || !(Number(price.amount) > 0)) return null;
  return (
    <View style={styles.answerBox} accessible accessibilityLabel={`سعر هذا الاختيار ${priceText(price)}${price.label ? `، ${price.label}` : ''}`}>
      <View style={styles.titleRow}>
        <Icon name="sell" size={14} color="accentStrong" />
        <AppText variant="captionStrong" color="accentStrong" style={styles.grow}>
          سعر هذا الاختيار
        </AppText>
      </View>
      <AppText variant="captionStrong" style={[styles.value, styles.stretch]}>
        {priceText(price)}
      </AppText>
      {!!price.label && (
        <AppText variant="caption" color="textSecondary" style={styles.stretch}>
          {price.label}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  answerBox: {
    alignSelf: 'stretch',
    gap: 2,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FBD9BD',
    backgroundColor: '#FFF4EA',
  },
  box: {
    alignSelf: 'stretch',
    gap: 2,
    marginTop: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FBD9BD',
    backgroundColor: '#FFF4EA',
  },
  panel: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  stretch: { alignSelf: 'stretch' },
  grow: { flex: 1 },
  value: { fontSize: 15, lineHeight: 22, color: colors.textPrimary },
  valuePanel: { fontSize: 18, lineHeight: 26 },
  disclaimer: { fontSize: 11, lineHeight: 17 },
});

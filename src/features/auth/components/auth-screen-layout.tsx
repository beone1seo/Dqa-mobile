import { Image, type ImageSource } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { BrandLockup } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { colors, spacing } from '@/design-system';
import { LegalLinks } from '@/features/legal/components/legal-links';
import type { LegalPresentation } from '@/features/legal/legal';

export const AUTH_HEROES = {
  login: require('@/assets/images/auth/auth-login-hero.webp'),
  register: require('@/assets/images/auth/auth-register-hero.webp'),
  security: require('@/assets/images/auth/auth-security-hero.webp'),
  changePassword: require('@/assets/images/auth/auth-change-password-hero.jpg'),
} as const satisfies Record<string, ImageSource>;

/** Visible hero height in the design is 219pt; the card overlaps the image by CARD_OVERLAP. */
const HERO_HEIGHT = 247;
const CARD_OVERLAP = 28;
export const AUTH_GUTTER = 22;

export type AuthScreenLayoutProps = {
  hero: keyof typeof AUTH_HEROES;
  /** Small caption at the top-left of the hero (e.g. "التحقق من البريد"). */
  heroCaption: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Pinned to the bottom of the card (e.g. "ليس لديك حساب؟ إنشاء حساب جديد"). */
  footer?: ReactNode;
  /** How the footer's legal links open: 'modal' on Register (the form stays mounted), else 'page'. */
  legalPresentation?: LegalPresentation;
};

/**
 * Shared frame of the authentication screens (design screens 6-9): navy illustration hero with
 * the white DQA lockup, overlapped by a white card with rounded top corners holding the form.
 */
export function AuthScreenLayout({ hero, heroCaption, title, subtitle, children, footer, legalPresentation = 'page' }: AuthScreenLayoutProps) {
  const insets = useSafeAreaInsets();

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="light" />
      {/* Keeps the focused field above the keyboard (the Android window is edge-to-edge, not resized). */}
      <KeyboardAwareScrollView
        style={styles.root}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={[styles.hero, { height: HERO_HEIGHT + insets.top }]}>
          <Image source={AUTH_HEROES[hero]} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessible={false} />
          <View style={styles.heroShade} pointerEvents="none" />
          <View style={[styles.heroBar, { marginTop: insets.top + 16 }]}>
            <BrandLockup tone="light" />
            <AppText variant="caption" color="textInverse" style={styles.heroCaption}>
              {heroCaption}
            </AppText>
          </View>
        </View>

        <View style={[styles.card, { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.md }]}>
          <AppText variant="title" color="textPrimary" accessibilityRole="header">
            {title}
          </AppText>
          {!!subtitle && (
            <AppText variant="body" color="textSecondary" style={styles.subtitle}>
              {subtitle}
            </AppText>
          )}
          <View style={styles.form}>{children}</View>
          <View style={styles.footer}>
            {footer}
            {/* Persistent access to the legal documents from every auth screen. */}
            <LegalLinks presentation={legalPresentation} />
          </View>
        </View>
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    backgroundColor: colors.backgroundInverse,
    overflow: 'hidden',
  },
  heroShade: {
    ...StyleSheet.absoluteFill,
    backgroundImage: 'linear-gradient(180deg, rgba(8, 26, 51, 0.6) 0%, rgba(8, 26, 51, 0) 42%)',
  },
  heroBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: AUTH_GUTTER,
  },
  heroCaption: {
    opacity: 0.92,
  },
  card: {
    flexGrow: 1,
    marginTop: -CARD_OVERLAP,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: AUTH_GUTTER,
    paddingTop: spacing.xl,
  },
  subtitle: {
    marginTop: 2,
  },
  form: {
    marginTop: 40,
    gap: 16,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
});

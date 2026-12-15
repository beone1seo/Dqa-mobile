import { router } from 'expo-router';
import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, radius, spacing } from '@/design-system';

/** Message shared by every account-only tab (طلباتي, مستنداتي, حسابي) for guests. */
export const GUEST_SIGN_IN_TITLE = 'سجل الدخول لعرض طلباتك أو مستنداتك أو ملفك الشخصي';

/**
 * Sign-in prompt of the account-only tabs for guests: one clear message and two full-width actions.
 * "تسجيل الدخول" leaves guest mode (the auth flow opens on Login); "إنشاء حساب جديد" leaves guest
 * mode and opens Register.
 */
export const GuestSignInPrompt = memo(function GuestSignInPrompt() {
  const { logout } = useAuth();
  const signIn = useCallback(() => void logout(), [logout]);
  const register = useCallback(() => void logout().then(() => setTimeout(() => router.push('/register'), 0)), [logout]);

  return (
    <View style={styles.card} accessibilityRole="summary">
      <View style={styles.icon}>
        <Icon name="lock" size={26} color="accentStrong" />
      </View>
      <AppText style={styles.title} accessibilityRole="header">
        {GUEST_SIGN_IN_TITLE}
      </AppText>
      <AppText style={styles.text}>طلباتك ورسائلك مع فريق دقة ومستنداتك وبيانات حسابك محفوظة في حسابك، وتظهر هنا بعد تسجيل الدخول.</AppText>
      <View style={styles.actions}>
        <Button variant="strong" icon="login" label="تسجيل الدخول" onPress={signIn} />
        <Button variant="secondary" icon="person_add" label="إنشاء حساب جديد" onPress={register} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E4EAF3',
    backgroundColor: colors.background,
  },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1E6' },
  // Centered paragraphs stretch to the card's width (never shrink-wrapped, see SINGLE_LINE_LABEL).
  title: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 27, color: colors.textPrimary },
  text: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xs },
});

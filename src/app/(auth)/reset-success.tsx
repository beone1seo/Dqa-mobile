import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { AuthScreenLayout } from '@/features/auth/components/auth-screen-layout';
import { colors } from '@/design-system';

/** Password changed. The user is not signed in automatically; they log in with the new password. */
export default function ResetSuccessScreen() {
  const { recovery, endRecovery } = useAuth();
  if (!recovery?.completed) return <Redirect href="/login" />;

  return (
    <AuthScreenLayout
      hero="security"
      heroCaption="استعادة الحساب"
      title="تم تغيير كلمة المرور بنجاح"
      subtitle="يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.">
      <View style={styles.badge}>
        <Icon name="check_circle" size={44} color="strengthOn" accessibilityLabel="تم بنجاح" />
      </View>
      <Button
        variant="strong"
        label="العودة إلى تسجيل الدخول"
        onPress={() => {
          endRecovery();
          if (router.canDismiss()) router.dismissAll();
          router.replace('/login');
        }}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
});

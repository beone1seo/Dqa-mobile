import { Redirect, router } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';
import { InlineLink } from '@/features/auth/components/auth-bits';
import { OtpVerificationView } from '@/features/auth/components/otp-verification-view';

/**
 * Password-recovery code verification. Separate from registration verification: it calls the
 * recovery endpoints, and only a verified recovery code unlocks the New Password screen.
 */
export default function VerifyResetOtpScreen() {
  const { recovery, verifyRecoveryOtp, resendRecovery } = useAuth();
  if (!recovery) return <Redirect href="/forgot-password" />;

  return (
    <OtpVerificationView
      heroCaption="استعادة الحساب"
      subtitle="إذا كان البريد مسجلاً لدينا، فقد أرسلنا إليه رمز استعادة كلمة المرور"
      maskedEmail={recovery.maskedEmail}
      timers={recovery.timers}
      onVerify={async (otp) => {
        await verifyRecoveryOtp(otp);
        router.replace('/reset-password');
      }}
      onResend={resendRecovery}
      footer={<InlineLink icon="arrow_forward" label="تعديل البريد الإلكتروني" onPress={() => router.replace('/forgot-password')} />}
    />
  );
}

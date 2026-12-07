import { Redirect, router } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';
import { InlineLink } from '@/features/auth/components/auth-bits';
import { OtpVerificationView } from '@/features/auth/components/otp-verification-view';

/**
 * Email verification after registration (design screen 9). Only reachable with a pending
 * verification ticket; on success the session starts and the root navigator opens Home.
 */
export default function VerifyEmailScreen() {
  const { verification, verifyEmail, resendVerification, cancelVerification } = useAuth();
  if (!verification) return <Redirect href="/login" />;

  return (
    <OtpVerificationView
      heroCaption="التحقق من البريد"
      subtitle="تم إرسال رمز التحقق إلى بريدك الإلكتروني"
      maskedEmail={verification.maskedEmail}
      timers={verification}
      onVerify={verifyEmail}
      onResend={resendVerification}
      footer={
        <InlineLink
          icon="arrow_forward"
          label="تعديل البريد الإلكتروني"
          onPress={() => {
            cancelVerification();
            router.replace('/register');
          }}
        />
      }
    />
  );
}

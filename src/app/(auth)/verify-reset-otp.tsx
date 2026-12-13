import { VerifyResetOtpView } from '@/features/auth/components/recovery-screens';

/** Recovery code verification, opened from Login. */
export default function VerifyResetOtpScreen() {
  return <VerifyResetOtpView flow="login" />;
}

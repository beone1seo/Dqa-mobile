import { VerifyResetOtpView } from '@/features/auth/components/recovery-screens';

/** Recovery code verification, opened from "تغيير كلمة المرور" while signed in (the same flow as Login's). */
export default function AccountVerifyResetOtpScreen() {
  return <VerifyResetOtpView flow="account" />;
}

import { ResetPasswordView } from '@/features/auth/components/recovery-screens';

/** New password after a verified recovery code, opened from "تغيير كلمة المرور" while signed in (the same flow as Login's). */
export default function AccountResetPasswordScreen() {
  return <ResetPasswordView flow="account" />;
}

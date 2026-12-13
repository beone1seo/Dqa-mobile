import { ForgotPasswordView } from '@/features/auth/components/recovery-screens';

/** Forgot password, opened from "تغيير كلمة المرور" while signed in (the same flow as Login's). */
export default function AccountForgotPasswordScreen() {
  return <ForgotPasswordView flow="account" />;
}

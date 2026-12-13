import { ForgotPasswordView } from '@/features/auth/components/recovery-screens';

/** Forgot password, opened from Login. */
export default function ForgotPasswordScreen() {
  return <ForgotPasswordView flow="login" />;
}

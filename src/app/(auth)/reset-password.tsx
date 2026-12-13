import { ResetPasswordView } from '@/features/auth/components/recovery-screens';

/** New password after a verified recovery code, opened from Login. */
export default function ResetPasswordScreen() {
  return <ResetPasswordView flow="login" />;
}

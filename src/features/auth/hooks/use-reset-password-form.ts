import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas';
import { useAuthForm } from './use-auth-form';

/**
 * New password (after a verified recovery code). `expired` is true once the server rejected the
 * reset authorization; the form is then locked and the user can request a new code.
 */
export function useResetPasswordForm() {
  const { recovery, resetPassword } = useAuth();

  const authForm = useAuthForm<ResetPasswordValues>({
    schema: resetPasswordSchema,
    defaultValues: { newPassword: '', confirmNewPassword: '' },
    apiFields: ['newPassword', 'confirmNewPassword'],
    dependents: { newPassword: ['confirmNewPassword'] },
    onValid: async ({ newPassword, confirmNewPassword }) => {
      await resetPassword(newPassword, confirmNewPassword);
      router.replace('/reset-success');
    },
  });

  return {
    ...authForm,
    recovery,
    newPassword: authForm.values.newPassword ?? '',
    expired: authForm.formErrorCode === 'RESET_TOKEN_INVALID',
    requestNewCode: () => router.replace('/forgot-password'),
  };
}

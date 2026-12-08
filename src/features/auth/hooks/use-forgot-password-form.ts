import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas';
import { useAuthForm } from './use-auth-form';

/** Forgot password: request a recovery code by email. */
export function useForgotPasswordForm() {
  const { startRecovery } = useAuth();

  return useAuthForm<ForgotPasswordValues>({
    schema: forgotPasswordSchema,
    defaultValues: { email: '' },
    apiFields: ['email'],
    onValid: async ({ email }) => {
      await startRecovery(email);
      router.push('/verify-reset-otp');
    },
  });
}

import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { RECOVERY_ROUTES, type RecoveryFlow } from '../recovery-flow';
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas';
import { useAuthForm } from './use-auth-form';

/** Forgot password: request a recovery code by email (signed in: the account's own address). */
export function useForgotPasswordForm(flow: RecoveryFlow) {
  const { user, startRecovery } = useAuth();
  const accountEmail = flow === 'account' ? (user?.email ?? null) : null;

  const authForm = useAuthForm<ForgotPasswordValues>({
    schema: forgotPasswordSchema,
    defaultValues: { email: accountEmail ?? '' },
    apiFields: ['email'],
    onValid: async ({ email }) => {
      await startRecovery(email);
      router.push(RECOVERY_ROUTES[flow].otp);
    },
  });

  return { ...authForm, accountEmail };
}

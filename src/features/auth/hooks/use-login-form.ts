import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { loginSchema, type LoginValues } from '../schemas';
import { useAuthForm } from './use-auth-form';

/** Login: email or Egyptian mobile number + password, plus guest access. */
export function useLoginForm() {
  const { login, continueAsGuest } = useAuth();

  const authForm = useAuthForm<LoginValues>({
    schema: loginSchema,
    defaultValues: { identifier: '', password: '' },
    apiFields: ['identifier', 'password'],
    onValid: async ({ identifier, password }) => {
      const outcome = await login(identifier, password);
      if (outcome === 'verificationRequired') router.push('/verify-email');
      // 'signedIn': the root navigator switches to Home automatically.
    },
  });

  return { ...authForm, continueAsGuest };
}

import { router } from 'expo-router';

import { legalConsentBody } from '@/features/legal/legal';

import type { RegisterBody } from '@/api/auth';
import { useAuth } from '@/context/auth-context';
import { registerSchema, type RegisterValues } from '../schemas';
import { normalizeEmail, normalizeName, type AnnualTransactionVolume } from '../validation';
import { useAuthForm } from './use-auth-form';

const DEFAULT_VALUES: RegisterValues = {
  firstName: '',
  secondName: '',
  thirdName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  annualTransactionVolume: null,
  /** Unchecked by default: the user must accept the Terms of Use and Privacy Policy explicitly. */
  legalConsent: false,
};

/**
 * Registration form values -> API body (names and email normalized, optional volume omitted).
 * The form only submits once the consent box is checked; the body then carries the versions of
 * the documents this app displays, which the backend checks against the versions in force.
 */
const toRegisterBody = (values: RegisterValues): RegisterBody => ({
  firstName: normalizeName(values.firstName),
  secondName: normalizeName(values.secondName),
  thirdName: normalizeName(values.thirdName),
  email: normalizeEmail(values.email),
  phone: values.phone.trim(),
  password: values.password,
  confirmPassword: values.confirmPassword,
  ...(values.annualTransactionVolume && { annualTransactionVolume: values.annualTransactionVolume }),
  legalConsent: legalConsentBody(),
});

/** Registration. On success the user continues to email verification. */
export function useRegisterForm() {
  const { register } = useAuth();

  const authForm = useAuthForm<RegisterValues>({
    schema: registerSchema,
    defaultValues: DEFAULT_VALUES,
    apiFields: Object.keys(DEFAULT_VALUES) as (keyof RegisterValues)[],
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { password: ['confirmPassword'] },
    onValid: async (values) => {
      await register(toRegisterBody(values));
      router.push('/verify-email');
    },
  });

  return {
    ...authForm,
    password: authForm.values.password ?? '',
    volume: authForm.values.annualTransactionVolume ?? null,
    setVolume: (value: AnnualTransactionVolume | null) => authForm.form.setValue('annualTransactionVolume', value),
  };
}

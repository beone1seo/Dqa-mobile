import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { legalConsentBody } from '@/features/legal/legal';

import { ApiClientError, isApiClientError } from '@/api';
import type { RegisterBody } from '@/api/auth';
import { pagesApi, type LegalVersions } from '@/api/pages';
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
 * the documents in force (from the backend), which the backend checks again.
 */
const toRegisterBody = (values: RegisterValues, versions: LegalVersions): RegisterBody => ({
  firstName: normalizeName(values.firstName),
  secondName: normalizeName(values.secondName),
  thirdName: normalizeName(values.thirdName),
  email: normalizeEmail(values.email),
  phone: values.phone.trim(),
  password: values.password,
  confirmPassword: values.confirmPassword,
  ...(values.annualTransactionVolume && { annualTransactionVolume: values.annualTransactionVolume }),
  legalConsent: legalConsentBody(versions),
});

/**
 * The backend refused the accepted document versions (documents updated meanwhile): its message
 * is shown under the consent box, whatever nested key it used (e.g. `legalConsent.termsVersion`).
 */
function legalConsentError(error: unknown): ApiClientError | null {
  if (!isApiClientError(error) || error.status !== 422) return null;
  const key = Object.keys(error.fieldErrors).find((field) => field === 'legalConsent' || field.startsWith('legalConsent.'));
  if (!key) return null;
  if (key === 'legalConsent') return error;
  return new ApiClientError(error.message, error.kind, error.status, {
    code: error.code,
    fieldErrors: { ...error.fieldErrors, legalConsent: error.fieldErrors[key] },
    details: error.details,
  });
}

/** Registration. On success the user continues to email verification. */
export function useRegisterForm() {
  const { register } = useAuth();

  // Versions of the legal documents in force: fetched when the form opens, again at submit if
  // that failed, and after the backend refused outdated ones.
  const versions = useRef<Promise<LegalVersions> | null>(null);
  const loadVersions = useCallback((force = false): Promise<LegalVersions> => {
    if (!force && versions.current) return versions.current;
    const request = pagesApi.legalVersions();
    versions.current = request;
    // A failed request is not kept: the next call asks again.
    request.catch(() => {
      if (versions.current === request) versions.current = null;
    });
    return request;
  }, []);
  useEffect(() => {
    loadVersions().catch(() => undefined);
  }, [loadVersions]);

  const authForm = useAuthForm<RegisterValues>({
    schema: registerSchema,
    defaultValues: DEFAULT_VALUES,
    apiFields: Object.keys(DEFAULT_VALUES) as (keyof RegisterValues)[],
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { password: ['confirmPassword'] },
    onValid: async (values) => {
      const accepted = await loadVersions();
      try {
        await register(toRegisterBody(values, accepted));
      } catch (error) {
        const outdated = legalConsentError(error);
        if (!outdated) throw error;
        // The next submit sends the versions now in force.
        loadVersions(true).catch(() => undefined);
        throw outdated;
      }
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

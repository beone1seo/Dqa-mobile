import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { isApiClientError } from '@/api';

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/**
 * Splits an API error into per-field messages (shown under the inputs) and a form-level message.
 * Backend messages are already Arabic and user-facing.
 */
export function splitApiError<K extends string>(error: unknown, fields: readonly K[]): { fieldErrors: FieldErrors<K>; formError: string | null } {
  if (!isApiClientError(error)) return { fieldErrors: {}, formError: 'حدث خطأ غير متوقع، حاول مرة أخرى' };
  const fieldErrors: FieldErrors<K> = {};
  for (const field of fields) {
    const message = error.fieldErrors[field];
    if (message) fieldErrors[field] = message;
  }
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return { fieldErrors, formError: hasFieldErrors && error.status === 422 ? null : error.message };
}

/**
 * Shows an API error on a React Hook Form form: field messages under their inputs, the rest as
 * the form-level message (`errors.root.server`, typed with the API error code when there is one).
 */
export function applyApiError<T extends FieldValues>(error: unknown, fields: readonly Path<T>[], setError: UseFormSetError<T>): void {
  const { fieldErrors, formError } = splitApiError(error, fields);
  for (const [field, message] of Object.entries(fieldErrors) as [Path<T>, string][]) setError(field, { type: 'server', message });
  if (formError) setError('root.server', { type: (isApiClientError(error) && error.code) || 'server', message: formError });
}

/** Seconds to wait from a 429 response, if the server provided one. */
export function retryAfterSeconds(error: unknown): number | null {
  if (!isApiClientError(error) || error.status !== 429) return null;
  const value = (error.details as { retryAfterSeconds?: unknown } | undefined)?.retryAfterSeconds;
  return typeof value === 'number' ? value : null;
}

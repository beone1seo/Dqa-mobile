import { z } from 'zod';

import { isApiClientError } from '@/api';
import type { CompanyRole, ReviewProfileDefaults, ReviewProfileInput } from '@/api/reviews';
import { normalizeEgyptianPhone, phoneError } from '@/features/auth/validation';
import { localPhone } from '@/features/profile/profile-fields';
import { requestFormSchema } from '@/features/reviews/request-form';

/** Details of a booking: the required fields of the review request form, plus company and notes. */
const { fullName, companyRole, phone, governorate, companyName } = requestFormSchema.shape.profile.shape;
export const bookingSchema = z.object({ fullName, phone, companyRole, governorate, companyName, description: requestFormSchema.shape.description });
export type BookingValues = z.infer<typeof bookingSchema>;
export const BOOKING_FIELDS = ['fullName', 'phone', 'companyRole', 'governorate', 'companyName', 'description'] as const;

type Defaults = ReviewProfileDefaults['profile'];

export const toBookingValues = (defaults: Partial<Defaults> | null): BookingValues => ({
  fullName: defaults?.fullName ?? '',
  phone: localPhone(defaults?.phone),
  companyRole: defaults?.companyRole ?? null,
  governorate: defaults?.governorate ?? '',
  companyName: defaults?.companyName ?? '',
  description: '',
});

/** Every required detail is already known: the customer only chooses how to be contacted. */
export const hasBookingDetails = (defaults: Partial<Defaults> | null): boolean =>
  !!defaults &&
  (defaults.fullName ?? '').trim().length >= 2 &&
  (defaults.governorate ?? '').trim().length >= 2 &&
  !!defaults.companyRole &&
  phoneError(localPhone(defaults.phone)) === null;

/** Known details (account, earlier requests) with the ones just typed; empty ones are left out. */
export function toProfileInput(defaults: Partial<Defaults> | null, values: BookingValues): ReviewProfileInput {
  const { description: _notes, ...typed } = values;
  const merged = { ...defaults, ...typed, phone: normalizeEgyptianPhone(values.phone) ?? values.phone.trim() };
  const known = Object.fromEntries(Object.entries(merged).flatMap(([key, value]) => (typeof value === 'string' && value.trim() ? [[key, value.trim()]] : [])));
  return known as ReviewProfileInput & { companyRole: CompanyRole };
}

/** The API names the details "profile.phone"; the form's field is "phone". */
export function withFormFieldNames(error: unknown): unknown {
  if (isApiClientError(error)) for (const [name, message] of Object.entries(error.fieldErrors)) error.fieldErrors[name.replace(/^profile\./, '')] = message;
  return error;
}

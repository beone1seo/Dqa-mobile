import { z } from 'zod';

import type { User } from '@/api/auth';
import type { AccountType, ProfileChanges, ProfileData } from '@/api/profile';
import type { AccountingStatus, CompanyRole, LegalEntity } from '@/api/reviews';
import type { IconName } from '@/design-system';
import { ruleSchema } from '@/features/auth/schemas';
import { confirmPasswordError, nameError, passwordError, phoneError, toAsciiDigits, type AnnualTransactionVolume } from '@/features/auth/validation';

/**
 * Profile forms: options and Zod schemas, mirroring the backend (modules/profile). The server
 * validates everything again. Keep in sync with the website: src/utils/profile-schemas.js.
 * The role / legal entity / accounting lists are the review requests' ones (reviews-meta.ts).
 */

export const ACCOUNT_TYPES: readonly { value: AccountType; label: string; icon: IconName }[] = [
  { value: 'company', label: 'شركة / مؤسسة', icon: 'corporate_fare' },
  { value: 'individual', label: 'فرد / نشاط مهني', icon: 'person' },
];

export const PROFILE_LIMITS = { companyName: 120, headquarters: 160, taxOffice: 120 } as const;

/** A business that is not established yet has no trade name or tax registration number. */
const isEstablished = (values: { legalEntity: string | null }) => values.legalEntity !== 'not_established';
const digitsOf = (value: string) => toAsciiDigits(value).replace(/[\s-]/g, '');

/** Control and bidi-override characters, refused by the backend too. */
const hasControlChars = (value: string) =>
  Array.from(value).some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return code < 0x20 || code === 0x7f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
  });

function lineError(raw: string, { max, required }: { max: number; required: boolean }): string | null {
  const value = raw.trim();
  if (!value) return required ? 'هذا الحقل مطلوب' : null;
  if (value.length < 2) return 'يجب ألا يقل عن حرفين';
  if (value.length > max) return `يجب ألا يزيد عن ${max} حرفاً`;
  return hasControlChars(value) ? 'يحتوي على رموز غير مسموح بها' : null;
}

function taxNumberError(raw: string, required: boolean): string | null {
  if (!raw.trim()) return required ? 'رقم التسجيل الضريبي مطلوب' : null;
  return /^\d{9}$/.test(digitsOf(raw)) ? null : 'رقم التسجيل الضريبي يجب أن يتكون من 9 أرقام';
}

function commercialRegisterError(raw: string): string | null {
  if (!raw.trim()) return null;
  return /^\d{1,20}$/.test(digitsOf(raw)) ? null : 'رقم السجل التجاري يجب أن يتكون من أرقام فقط (بحد أقصى 20 رقماً)';
}

const text = z.string();
const choice = z.string().nullable();

/** "تعديل البيانات الشخصية". The email is shown but not editable (verified sign-in address). */
export const personalDataSchema = ruleSchema(
  { firstName: text, secondName: text, thirdName: text, phone: text },
  {
    firstName: (v) => nameError(v.firstName),
    secondName: (v) => nameError(v.secondName),
    thirdName: (v) => nameError(v.thirdName),
    phone: (v) => phoneError(v.phone),
  },
);
export type PersonalDataValues = z.infer<typeof personalDataSchema>;

/** "استكمال البيانات". */
export const establishmentSchema = ruleSchema(
  {
    accountType: choice,
    companyRole: choice,
    companyName: text,
    legalEntity: choice,
    taxRegistrationNumber: text,
    commercialRegisterNumber: text,
    taxOffice: text,
    headquarters: text,
    additionalPhone: text,
    annualTransactionVolume: choice,
    accountingStatus: choice,
  },
  {
    accountType: (v) => (v.accountType ? null : 'اختر نوع الحساب'),
    companyRole: (v) => (v.companyRole ? null : 'اختر صفتك في الشركة'),
    companyName: (v) => lineError(v.companyName, { max: PROFILE_LIMITS.companyName, required: isEstablished(v) }),
    taxRegistrationNumber: (v) => taxNumberError(v.taxRegistrationNumber, isEstablished(v)),
    commercialRegisterNumber: (v) => commercialRegisterError(v.commercialRegisterNumber),
    taxOffice: (v) => lineError(v.taxOffice, { max: PROFILE_LIMITS.taxOffice, required: false }),
    headquarters: (v) => lineError(v.headquarters, { max: PROFILE_LIMITS.headquarters, required: true }),
    additionalPhone: (v) => (v.additionalPhone.trim() ? phoneError(v.additionalPhone) : null),
  },
);
export type EstablishmentValues = z.infer<typeof establishmentSchema>;

export const changePasswordSchema = ruleSchema(
  { currentPassword: text, newPassword: text, confirmNewPassword: text },
  {
    currentPassword: (v) => (v.currentPassword ? null : 'كلمة المرور الحالية مطلوبة'),
    newPassword: (v) =>
      passwordError(v.newPassword) ?? (v.newPassword === v.currentPassword ? 'كلمة المرور الجديدة يجب أن تختلف عن الحالية' : null),
    confirmNewPassword: (v) => confirmPasswordError(v.newPassword, v.confirmNewPassword),
  },
);
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

/** +201012345678 -> 01012345678 (as typed in Egypt). */
export const localPhone = (phone: string | null | undefined) => (phone ?? '').replace(/^\+20/, '0');

export const fullNameOf = (user: User) => [user.firstName, user.secondName, user.thirdName].filter(Boolean).join(' ');

/** First letters of the first two names ("أحمد محمود" -> "أ م"). */
export const initialsOf = (user: User) => [user.firstName, user.secondName].map((name) => Array.from(name ?? '')[0] ?? '').join(' ');

export const toEstablishmentValues = ({ user, profile }: ProfileData): EstablishmentValues => ({
  accountType: profile.accountType,
  companyRole: profile.companyRole,
  companyName: profile.companyName ?? '',
  legalEntity: profile.legalEntity,
  taxRegistrationNumber: profile.taxRegistrationNumber ?? '',
  commercialRegisterNumber: profile.commercialRegisterNumber ?? '',
  taxOffice: profile.taxOffice ?? '',
  headquarters: profile.headquarters ?? '',
  additionalPhone: localPhone(profile.additionalPhone),
  annualTransactionVolume: user.annualTransactionVolume,
  accountingStatus: profile.accountingStatus,
});

/** Blank fields are sent as null, which clears them (the schema refuses blank required ones). */
export const toEstablishmentChanges = (values: EstablishmentValues): ProfileChanges => ({
  accountType: values.accountType as AccountType,
  companyRole: values.companyRole as CompanyRole,
  companyName: values.companyName.trim() || null,
  legalEntity: values.legalEntity as LegalEntity | null,
  taxRegistrationNumber: values.taxRegistrationNumber.trim() || null,
  commercialRegisterNumber: values.commercialRegisterNumber.trim() || null,
  taxOffice: values.taxOffice.trim() || null,
  headquarters: values.headquarters.trim(),
  additionalPhone: values.additionalPhone.trim() || null,
  annualTransactionVolume: values.annualTransactionVolume as AnnualTransactionVolume | null,
  accountingStatus: values.accountingStatus as AccountingStatus | null,
});

export const ESTABLISHMENT_FIELDS = Object.keys(establishmentSchema.shape) as (keyof EstablishmentValues)[];

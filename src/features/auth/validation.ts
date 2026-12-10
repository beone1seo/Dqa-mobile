/**
 * Client-side mirror of the backend identity rules (backend/src/modules/auth/auth.rules.ts),
 * used for instant feedback. The server re-validates everything and is the authority.
 * Keep in sync with the backend and with website/DQA/src/features/auth/validation.js.
 */

import { toAsciiDigits } from '@/utils/digits';

export { toAsciiDigits };

// Names -----------------------------------------------------------------------
const LETTER = 'A-Za-z\\u0621-\\u063A\\u0641-\\u064A\\u0671-\\u06D3';
const MARK = '\\u064B-\\u0652\\u0670';
const NAME_PATTERN = new RegExp(`^[${LETTER}][${LETTER}${MARK}]*(?:[ '\\-][${LETTER}][${LETTER}${MARK}]*)*$`, 'u');

export function normalizeName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function nameError(raw: string): string | null {
  const name = normalizeName(raw);
  if (!name) return 'هذا الحقل مطلوب';
  const letters = name.replace(/[ '\-\u064B-\u0652\u0670]/g, '');
  if (letters.length < 2) return 'يجب ألا يقل الاسم عن حرفين';
  if (name.length > 30) return 'يجب ألا يزيد الاسم عن 30 حرفاً';
  if (/\d|[\u0660-\u0669\u06F0-\u06F9]/.test(name)) return 'الاسم لا يمكن أن يحتوي على أرقام';
  if (!NAME_PATTERN.test(name)) return 'الاسم يجب أن يحتوي على حروف عربية أو إنجليزية فقط';
  if (/(.)\1\1/u.test(letters)) return 'يرجى إدخال اسم حقيقي';
  return null;
}

// Email -----------------------------------------------------------------------
const EMAIL_PATTERN =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]{1,64}(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

export function emailError(raw: string): string | null {
  const email = normalizeEmail(raw);
  if (!email) return 'البريد الإلكتروني مطلوب';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return 'يرجى إدخال بريد إلكتروني صحيح';
  return null;
}

// Egyptian mobile numbers -------------------------------------------------------
const EGYPT_MOBILE_PATTERN = /^(?:\+20|0020|0)(1[0125]\d{8})$/;

export function normalizeEgyptianPhone(value: string): string | null {
  const compact = toAsciiDigits(value).replace(/[\s().-]/g, '');
  const match = EGYPT_MOBILE_PATTERN.exec(compact);
  return match ? `+20${match[1]}` : null;
}

export function phoneError(raw: string): string | null {
  if (!raw.trim()) return 'رقم الهاتف مطلوب';
  return normalizeEgyptianPhone(raw) ? null : 'يرجى إدخال رقم موبايل مصري صحيح (مثل 01012345678)';
}

/** Login identifier: email or Egyptian mobile number. */
export function identifierError(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'البريد الإلكتروني أو رقم الهاتف مطلوب';
  if (value.includes('@')) return emailError(value) ? 'يرجى إدخال بريد إلكتروني صحيح' : null;
  return normalizeEgyptianPhone(value) ? null : 'أدخل بريداً إلكترونياً أو رقم موبايل مصري صحيح';
}

// Password policy -------------------------------------------------------------
export const PASSWORD_MAX_LENGTH = 64;

export type PasswordRuleId = 'length' | 'case' | 'special' | 'digit';

/** Rules shown in the strength card. `required` rules are the enforced policy; `digit` only adds strength. */
export const PASSWORD_RULES: readonly { id: PasswordRuleId; label: string; required: boolean; test: (p: string) => boolean }[] = [
  { id: 'length', label: '8 أحرف على الأقل.', required: true, test: (p) => p.length >= 8 },
  { id: 'case', label: 'حرف كبير وحرف صغير.', required: true, test: (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { id: 'digit', label: 'رقم واحد على الأقل (اختياري).', required: false, test: (p) => /\d/.test(p) },
  { id: 'special', label: 'رمز خاص واحد على الأقل.', required: true, test: (p) => /[!-/:-@[-`{-~]/.test(p) },
];

export type PasswordStrength = 'empty' | 'weak' | 'medium' | 'strong';

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return 'empty';
  const requiredMet = PASSWORD_RULES.filter((r) => r.required && r.test(password)).length;
  const requiredTotal = PASSWORD_RULES.filter((r) => r.required).length;
  if (requiredMet < requiredTotal) return requiredMet >= 2 ? 'medium' : 'weak';
  return password.length >= 12 || /\d/.test(password) ? 'strong' : 'medium';
}

export function passwordError(password: string): string | null {
  if (!password) return 'كلمة المرور مطلوبة';
  if (password.length > PASSWORD_MAX_LENGTH || new TextEncoder().encode(password).length > 72) {
    return `يجب ألا تزيد كلمة المرور عن ${PASSWORD_MAX_LENGTH} حرفاً`;
  }
  const failed = PASSWORD_RULES.filter((r) => r.required && !r.test(password));
  if (failed.length) return 'كلمة المرور لا تستوفي الشروط المطلوبة';
  return null;
}

export function confirmPasswordError(password: string, confirm: string): string | null {
  if (!confirm) return 'تأكيد كلمة المرور مطلوب';
  return password === confirm ? null : 'كلمتا المرور غير متطابقتين';
}

// Financial classification ------------------------------------------------------
/** Registration requires explicit acceptance of the legal documents (same message as the backend). */
export const LEGAL_CONSENT_REQUIRED = 'يجب الموافقة على الشروط والأحكام وسياسة الخصوصية لإنشاء الحساب';
export function legalConsentError(accepted: boolean): string | null {
  return accepted === true ? null : LEGAL_CONSENT_REQUIRED;
}

export const ANNUAL_TRANSACTION_VOLUME_QUESTION = 'حجم تعاملاتك السنوية تقريباً كام؟';
export const ANNUAL_TRANSACTION_VOLUMES = [
  { value: 'just_starting', label: 'لسه ببدأ' },
  { value: 'under_1m', label: 'أقل من مليون' },
  { value: 'from_1m_to_20m', label: 'من 1 لـ 20 مليون' },
  { value: 'over_20m', label: 'أكتر من 20 مليون' },
] as const;
export type AnnualTransactionVolume = (typeof ANNUAL_TRANSACTION_VOLUMES)[number]['value'];

// OTP -------------------------------------------------------------------------
export const OTP_LENGTH = 6;

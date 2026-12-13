import { z } from 'zod';

import {
  ANNUAL_TRANSACTION_VOLUMES,
  confirmPasswordError,
  emailError,
  identifierError,
  legalConsentError,
  nameError,
  passwordError,
  phoneError,
  type AnnualTransactionVolume,
} from './validation';

/**
 * Zod schemas of the auth forms. Messages come from the shared rule functions in validation.ts,
 * so every form reports exactly the same Arabic messages, in the same priority, as before; the
 * rules stay the single source of truth (and mirror the backend).
 *
 * `rules` maps each field to a check over all form values (cross-field checks such as password
 * confirmation included) that returns an error message or null.
 */
export function ruleSchema<Shape extends z.ZodRawShape>(shape: Shape, rules: Partial<Record<keyof Shape, (values: z.output<z.ZodObject<Shape>>) => string | null>>) {
  return z.object(shape).superRefine((values, ctx) => {
    for (const [field, rule] of Object.entries(rules)) {
      const message = rule?.(values);
      if (message) ctx.addIssue({ code: 'custom', path: [field], message });
    }
  });
}

const text = z.string();
const annualTransactionVolume = z.enum(ANNUAL_TRANSACTION_VOLUMES.map((option) => option.value) as [AnnualTransactionVolume, ...AnnualTransactionVolume[]]);

export const loginSchema = ruleSchema(
  { identifier: text, password: text },
  {
    identifier: (v) => identifierError(v.identifier),
    // Login only requires a password; the policy applies when one is created.
    password: (v) => (v.password ? null : 'كلمة المرور مطلوبة'),
  },
);
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = ruleSchema(
  {
    firstName: text,
    secondName: text,
    thirdName: text,
    phone: text,
    email: text,
    password: text,
    confirmPassword: text,
    annualTransactionVolume: annualTransactionVolume.nullable(),
    legalConsent: z.boolean(),
  },
  {
    firstName: (v) => nameError(v.firstName),
    secondName: (v) => nameError(v.secondName),
    thirdName: (v) => nameError(v.thirdName),
    phone: (v) => phoneError(v.phone),
    email: (v) => emailError(v.email),
    password: (v) => passwordError(v.password),
    confirmPassword: (v) => confirmPasswordError(v.password, v.confirmPassword),
    legalConsent: (v) => legalConsentError(v.legalConsent),
  },
);
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = ruleSchema({ email: text }, { email: (v) => emailError(v.email) });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = ruleSchema(
  { newPassword: text, confirmNewPassword: text },
  {
    newPassword: (v) => passwordError(v.newPassword),
    confirmNewPassword: (v) => confirmPasswordError(v.newPassword, v.confirmNewPassword),
  },
);
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

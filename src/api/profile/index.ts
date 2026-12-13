import type { User } from '../auth/types';
import { api } from '../client';
import type { AccountingStatus, CompanyRole, LegalEntity, TransactionVolume } from '../reviews';

/**
 * The signed-in user's own profile (/api/profile, the same API the website uses). The session
 * identifies the account: no user id is ever sent.
 */

export type AccountType = 'company' | 'individual';

/** Establishment details; null = not provided yet. */
export type EstablishmentProfile = {
  accountType: AccountType | null;
  companyRole: CompanyRole | null;
  companyName: string | null;
  taxRegistrationNumber: string | null;
  commercialRegisterNumber: string | null;
  headquarters: string | null;
  additionalPhone: string | null;
  taxOffice: string | null;
  legalEntity: LegalEntity | null;
  accountingStatus: AccountingStatus | null;
};

export type ProfileData = {
  user: User;
  profile: EstablishmentProfile;
  completion: { complete: boolean; missingFields: string[] };
};

/** Only the fields sent are changed; null clears an optional one. The email is not editable. */
export type ProfileChanges = Partial<Pick<User, 'firstName' | 'secondName' | 'thirdName' | 'phone'>> & {
  annualTransactionVolume?: TransactionVolume | null;
} & Partial<EstablishmentProfile>;

export const profileApi = {
  get: () => api.get<ProfileData>('/profile'),
  update: (changes: ProfileChanges) => api.patch<ProfileData>('/profile', changes),
};

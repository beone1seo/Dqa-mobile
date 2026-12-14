import type { QuestionnaireAnswer } from '@/api/catalog';

/**
 * Unfinished answers, kept in memory while the app runs: leaving a service and coming back, or
 * signing in, continues where the customer stopped. Only question / answer ids.
 */
export type QuestionnaireDraft = {
  answers: QuestionnaireAnswer[];
  index: number;
  done: boolean;
};

const drafts = new Map<string, QuestionnaireDraft>();
/** Service (slug path) to reopen right after signing in. */
let returnPath: readonly string[] | null = null;

export const readDraft = (serviceId: string): QuestionnaireDraft | null => drafts.get(serviceId) ?? null;
export const saveDraft = (serviceId: string, draft: QuestionnaireDraft): void => void drafts.set(serviceId, draft);
export const clearDraft = (serviceId: string): void => void drafts.delete(serviceId);

export function returnAfterLogin(path: readonly string[]): void {
  returnPath = path;
}

/** Forgets every unfinished questionnaire and the pending return (the account was deleted). */
export function clearAllDrafts(): void {
  drafts.clear();
  returnPath = null;
}

/** The service to reopen, once. */
export function takeReturnPath(): readonly string[] | null {
  const path = returnPath;
  returnPath = null;
  return path;
}

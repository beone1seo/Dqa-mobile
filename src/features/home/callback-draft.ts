export type CallbackDraft = { name: string; phone: string; topic: string };

let pending: CallbackDraft | null = null;

export function keepCallbackDraft(draft: CallbackDraft): void {
  pending = draft;
}

/** The kept form, once. */
export function takeCallbackDraft(): CallbackDraft | null {
  const value = pending;
  pending = null;
  return value;
}

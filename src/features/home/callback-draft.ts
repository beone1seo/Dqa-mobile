/**
 * The Home call-back form ("محتاج مساعدة من فريق دقة؟") is for signed-in customers only (the API
 * answers guests 401). A guest who presses "إرسال طلب التواصل" goes to Login / Register; what they
 * typed is kept here (memory only, never stored on the device) and put back in the form on Home
 * right after signing in, ready to send. Same pattern as the calculator (return-after-login.ts).
 */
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

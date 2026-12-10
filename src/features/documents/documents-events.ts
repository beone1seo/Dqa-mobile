/**
 * One-shot message from the upload screen to the documents list ("تم حفظ المستند"), read when the
 * list regains focus. Holds a confirmation text only, never document data.
 */
let pendingNotice: string | null = null;

export function announceDocumentSaved(message: string): void {
  pendingNotice = message;
}

export function takeDocumentNotice(): string | null {
  const message = pendingNotice;
  pendingNotice = null;
  return message;
}

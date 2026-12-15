let pendingNotice: string | null = null;

export function announceDocumentSaved(message: string): void {
  pendingNotice = message;
}

export function takeDocumentNotice(): string | null {
  const message = pendingNotice;
  pendingNotice = null;
  return message;
}

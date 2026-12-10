/** Publication date in Arabic (e.g. "١٠ ديسمبر ٢٠٢٦"), or null when unknown / invalid. */
export function formatPublishedAt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** Number of clauses with Arabic agreement: بند واحد، بندان، 3 بنود، 11 بندًا. */
export function clauseCount(count: number): string {
  if (count === 1) return 'بند واحد';
  if (count === 2) return 'بندان';
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${count} بنود`;
  return `${count} بندًا`;
}

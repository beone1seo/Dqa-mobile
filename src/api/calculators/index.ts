import { api } from '../client';

/**
 * "الآلة الحاسبة" (public: GET /api/calculators...). Pages, texts, options and questions come from
 * the backend (Dashboard: "إدارة الآلة الحاسبة"); every result is calculated by the backend with the
 * published rules, so the app bundles no rate, threshold, recommendation or fee. The website reads
 * the same API.
 */
export type CalculatorPageKey = 'tax' | 'advisor' | 'references';
export type CalculatorKind = 'simplified_tax' | 'withholding_tax' | 'vat' | 'situation' | 'advisor' | 'entity_comparison' | 'tax_calendar';

export type CalculatorSettings = { title: string; intro: string; disclaimer: string; pendingMessage: string };

export type CalculatorPageSummary = {
  key: CalculatorPageKey;
  title: string;
  description: string;
  /** Material Symbols name from the catalogue's allowed icons. */
  icon: string;
  tools: { key: string; kind: CalculatorKind; title: string; icon: string }[];
};

export type CalculatorIndex = { settings: CalculatorSettings; pages: CalculatorPageSummary[] };

type Option = { id: string; label: string };

/** `config` by kind (rates stay on the server). Null when the tool is disabled. */
export type SimplifiedTaxConfig = { bands: { upTo: number; rateLabel: string }[]; zeroRateLabel: string; aboveRateLabel: string };
export type WithholdingConfig = { threshold: number; options: Option[] };
export type VatConfig = { options: Option[] };
export type SituationConfig = { options: (Option & { message: string; alert: boolean })[] };
export type AdvisorConfig = { questions: (Option & { options: Option[] })[] };
export type ComparisonConfig = { columns: string[]; rows: { id: string; criterion: string; values: string[] }[] };
export type CalendarConfig = { entries: { id: string; obligation: string; deadline: string; details: string }[] };

type ToolBase<K extends CalculatorKind, C> = {
  key: string;
  kind: K;
  title: string;
  description: string;
  icon: string;
  isEnabled: boolean;
  /** Labels of the fields and results (keys depend on the kind). */
  texts: Record<string, string>;
  config: C | null;
};

export type CalculatorTool =
  | ToolBase<'simplified_tax', SimplifiedTaxConfig>
  | ToolBase<'withholding_tax', WithholdingConfig>
  | ToolBase<'vat', VatConfig>
  | ToolBase<'situation', SituationConfig>
  | ToolBase<'advisor', AdvisorConfig>
  | ToolBase<'entity_comparison', ComparisonConfig>
  | ToolBase<'tax_calendar', CalendarConfig>;

export type CalculatorPage = {
  settings: CalculatorSettings;
  page: Omit<CalculatorPageSummary, 'tools'>;
  tools: CalculatorTool[];
};

export type SimplifiedTaxResult = {
  amount: number;
  status: 'zero' | 'band' | 'above';
  rate: number | null;
  rateLabel: string;
  /** Null above the last band (`message` is shown instead). */
  tax: number | null;
  message: string | null;
};
export type WithholdingResult = { amount: number; option: Option; rate: number; belowThreshold: boolean; withheld: number; net: number };
export type VatResult = { amount: number; option: Option; rate: number; vat: number; total: number };
/** A pending output carries the pending message, never an unapproved value. */
export type AdvisorOutput = { label: string; status: 'approved' | 'pending'; text: string };
export type AdvisorResult = {
  answers: { question: string; option: string }[];
  recommendation: AdvisorOutput;
  fee: AdvisorOutput;
  documents: AdvisorOutput;
  pending: boolean;
};

export type CalculateBody = { amount?: string; option?: string; answers?: Record<string, string> };

/**
 * Tools the app does not show. "situation" is the workbook's quick health check ("الفحص الصحي السريع
 * لشركتك"), removed from the financial advisor (it stays editable in the Dashboard).
 */
const HIDDEN_KINDS: ReadonlySet<CalculatorKind> = new Set(['situation']);

/**
 * Wording copied from the Excel workbook that means nothing in the app ("the yellow lists", "type:"
 * before choices that are dropdowns here). Applied to every text of the calculator pages.
 */
export function readableCalculatorText(text: string): string {
  return text
    .replace(/\s*\((?:اختر\s+)?(?:إجاباتك\s+)?من\s+القوائم\s+الصفراء\)/g, '')
    .replace(/\s*(?:باللون|بالون)\s+الأصفر/g, '')
    .replace(/\(\s*اكتب\s*:\s*/g, '(')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** Every string of a calculators response, made readable (see readableCalculatorText). */
function readable<T>(value: T): T {
  if (typeof value === 'string') return readableCalculatorText(value) as T;
  if (Array.isArray(value)) return value.map(readable) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, readable(item)])) as T;
  return value;
}

export const calculatorsApi = {
  index: () =>
    api
      .get<CalculatorIndex>('/calculators')
      .then((data) => readable({ ...data, pages: data.pages.map((page) => ({ ...page, tools: page.tools.filter((tool) => !HIDDEN_KINDS.has(tool.kind)) })) })),
  page: (key: CalculatorPageKey) =>
    api
      .get<CalculatorPage>(`/calculators/pages/${encodeURIComponent(key)}`)
      .then((data) => readable({ ...data, tools: data.tools.filter((tool) => !HIDDEN_KINDS.has(tool.kind)) })),
  calculate: <R>(key: string, body: CalculateBody) =>
    api.post<{ kind: CalculatorKind; result: R }>(`/calculators/tools/${encodeURIComponent(key)}/calculate`, body).then(readable),
};

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  AdvisorConfig,
  AdvisorOutput,
  AdvisorResult,
  CalendarConfig,
  CalculatorTool,
  ComparisonConfig,
  SimplifiedTaxResult,
  SituationConfig,
  VatResult,
  WithholdingResult,
} from '@/api/calculators';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';

import { formatEgp, formatRate, normalizeAmount, useCalculation } from '../use-calculators';
import { BORDER, InlineError, OptionSelect, PAGE_BACKGROUND, PendingBadge, ResultRows, ToolCard, Unavailable, type ResultRow } from './calculator-parts';

/**
 * The calculators of "الآلة الحاسبة". Each one sends its inputs to the backend and shows the
 * result it returns: rates, thresholds and recommendations are never computed in the app.
 */

type ToolOf<K extends CalculatorTool['kind']> = Extract<CalculatorTool, { kind: K }>;

/** Amount field (+ optional option list) and the "احسب" button, shared by the tax calculators. */
function AmountForm<R>({
  tool,
  amountLabel,
  optionLabel,
  options,
  rows,
}: {
  tool: CalculatorTool;
  amountLabel: string;
  optionLabel?: string;
  options?: { id: string; label: string }[];
  rows: (result: R) => ResultRow[];
}) {
  const [amount, setAmount] = useState('');
  const [option, setOption] = useState('');
  const { result, loading, error, fieldErrors, run, reset } = useCalculation<R>(tool.key);
  const submit = () => void run({ amount: normalizeAmount(amount), ...(options ? { option } : {}) });

  return (
    <View style={local.form}>
      <TextField
        label={amountLabel}
        value={amount}
        onChangeText={(text) => {
          setAmount(text);
          if (result) reset();
        }}
        keyboardType="decimal-pad"
        inputMode="decimal"
        valueDirection="ltr"
        valueAlign="left"
        placeholder="0"
        returnKeyType="done"
        onSubmitEditing={submit}
        error={fieldErrors.amount ?? null}
      />
      {options && optionLabel ? (
        <OptionSelect
          label={optionLabel}
          value={option}
          options={options}
          onChange={(id) => {
            setOption(id);
            if (result) reset();
          }}
          error={fieldErrors.option ?? null}
        />
      ) : null}
      <Button label="احسب" variant="accent" icon="calculate" loading={loading} onPress={submit} />
      <InlineError message={error} />
      {result ? <ResultRows rows={rows(result)} /> : null}
    </View>
  );
}

function SimplifiedTaxTool({ tool }: { tool: ToolOf<'simplified_tax'> }) {
  const t = tool.texts;
  return (
    <AmountForm<SimplifiedTaxResult>
      tool={tool}
      amountLabel={t.inputLabel ?? ''}
      rows={(result) => [
        { label: t.rateLabel ?? '', value: result.rateLabel },
        { label: t.taxLabel ?? '', value: result.tax === null ? (result.message ?? '') : formatEgp(result.tax), strong: true },
      ]}
    />
  );
}

function WithholdingTaxTool({ tool }: { tool: ToolOf<'withholding_tax'> }) {
  const t = tool.texts;
  return (
    <AmountForm<WithholdingResult>
      tool={tool}
      amountLabel={t.amountLabel ?? ''}
      optionLabel={t.typeLabel ?? ''}
      options={tool.config?.options ?? []}
      rows={(result) => [
        { label: t.rateLabel ?? '', value: formatRate(result.rate) },
        { label: t.withheldLabel ?? '', value: formatEgp(result.withheld) },
        { label: t.netLabel ?? '', value: formatEgp(result.net), strong: true },
      ]}
    />
  );
}

function VatTool({ tool }: { tool: ToolOf<'vat'> }) {
  const t = tool.texts;
  return (
    <AmountForm<VatResult>
      tool={tool}
      amountLabel={t.amountLabel ?? ''}
      optionLabel={t.categoryLabel ?? ''}
      options={tool.config?.options ?? []}
      rows={(result) => [
        { label: t.rateLabel ?? '', value: formatRate(result.rate) },
        { label: t.vatLabel ?? '', value: formatEgp(result.vat) },
        { label: t.totalLabel ?? '', value: formatEgp(result.total), strong: true },
      ]}
    />
  );
}

/** "ما هو وضعك الحالي؟": the message of the chosen situation (texts from the Dashboard). */
function SituationTool({ tool, config }: { tool: CalculatorTool; config: SituationConfig }) {
  const [value, setValue] = useState('');
  const chosen = config.options.find((option) => option.id === value);
  return (
    <View style={local.form}>
      <OptionSelect label={tool.texts.questionLabel ?? ''} value={value} options={config.options} onChange={setValue} />
      {chosen?.message ? (
        <View style={[local.message, chosen.alert && local.messageAlert]} accessibilityLiveRegion="polite">
          <Icon name={chosen.alert ? 'report' : 'info'} size={18} color={chosen.alert ? 'danger' : 'textPrimary'} />
          <AppText style={[local.messageText, chosen.alert && local.messageTextAlert]}>{chosen.message}</AppText>
        </View>
      ) : null}
    </View>
  );
}

function AdvisorOutputView({ output }: { output: AdvisorOutput }) {
  return (
    <View style={local.output}>
      <View style={local.outputHead}>
        <AppText style={local.outputLabel}>{output.label}</AppText>
        {output.status === 'pending' ? <PendingBadge /> : null}
      </View>
      <AppText style={[local.outputText, output.status === 'pending' && local.outputPending]}>{output.text}</AppText>
    </View>
  );
}

/** An advisor: its questions, then the recommendation, minimum fee and documents from the backend. */
function AdvisorTool({ tool, config }: { tool: CalculatorTool; config: AdvisorConfig }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const { result, loading, error, fieldErrors, run, reset } = useCalculation<AdvisorResult>(tool.key);
  const complete = config.questions.every((question) => answers[question.id]);

  return (
    <View style={local.form}>
      {config.questions.map((question) => (
        <OptionSelect
          key={question.id}
          label={question.label}
          value={answers[question.id] ?? ''}
          options={question.options}
          onChange={(id) => {
            setAnswers((current) => ({ ...current, [question.id]: id }));
            if (result) reset();
          }}
          error={fieldErrors[`answers.${question.id}`] ?? null}
        />
      ))}
      <Button label="اعرض التوصية" variant="accent" icon="fact_check" loading={loading} disabled={!complete} onPress={() => void run({ answers })} />
      <InlineError message={error ?? fieldErrors.answers ?? null} />
      {result ? (
        <View style={local.outputs} accessibilityLiveRegion="polite">
          <AdvisorOutputView output={result.recommendation} />
          <AdvisorOutputView output={result.fee} />
          <AdvisorOutputView output={result.documents} />
        </View>
      ) : null}
    </View>
  );
}

/** "مقارنة الكيانات": one card per criterion (a 4-column table does not fit a phone). */
function EntityComparisonTool({ tool, config }: { tool: CalculatorTool; config: ComparisonConfig }) {
  return (
    <View style={local.list}>
      {config.rows.map((row) => (
        <View key={row.id} style={local.entry}>
          {!!tool.texts.criterionHeader && <AppText style={local.pairLabel}>{tool.texts.criterionHeader}</AppText>}
          <AppText style={local.entryTitle}>{row.criterion}</AppText>
          {config.columns.map((column, index) => (
            <View key={`${row.id}-${index}`} style={[local.pair, index > 0 && local.pairDivider]}>
              <AppText style={local.pairLabel}>{column}</AppText>
              <AppText style={local.pairValue}>{row.values[index] ?? ''}</AppText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** "التقويم الضريبي": obligation, deadline and details of each entry. */
function TaxCalendarTool({ tool, config }: { tool: CalculatorTool; config: CalendarConfig }) {
  const t = tool.texts;
  return (
    <View style={local.list}>
      {config.entries.map((entry) => (
        <View key={entry.id} style={local.entry}>
          {!!t.obligationHeader && <AppText style={local.pairLabel}>{t.obligationHeader}</AppText>}
          <AppText style={local.entryTitle}>{entry.obligation}</AppText>
          <View style={local.deadline}>
            <Icon name="schedule" size={16} color="accentStrong" />
            <AppText style={local.deadlineText}>{[t.deadlineHeader, entry.deadline].filter(Boolean).join(': ')}</AppText>
          </View>
          {!!entry.details && (
            <AppText style={local.pairValue}>
              {t.detailsHeader ? `${t.detailsHeader}: ` : ''}
              {entry.details}
            </AppText>
          )}
        </View>
      ))}
    </View>
  );
}

function ToolBody({ tool }: { tool: CalculatorTool }) {
  if (!tool.isEnabled || !tool.config) return <Unavailable />;
  switch (tool.kind) {
    case 'simplified_tax':
      return <SimplifiedTaxTool tool={tool} />;
    case 'withholding_tax':
      return <WithholdingTaxTool tool={tool} />;
    case 'vat':
      return <VatTool tool={tool} />;
    case 'situation':
      return <SituationTool tool={tool} config={tool.config} />;
    case 'advisor':
      return <AdvisorTool tool={tool} config={tool.config} />;
    case 'entity_comparison':
      return <EntityComparisonTool tool={tool} config={tool.config} />;
    case 'tax_calendar':
      return <TaxCalendarTool tool={tool} config={tool.config} />;
    default:
      return null;
  }
}

/** One calculator in its card. */
export function CalculatorToolCard({ tool, heading }: { tool: CalculatorTool; heading?: string }) {
  return (
    <ToolCard icon={tool.icon} title={heading || tool.title} description={tool.description}>
      <ToolBody tool={tool} />
    </ToolCard>
  );
}

const local = StyleSheet.create({
  form: { gap: spacing.md },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, backgroundColor: '#EEF3FF', borderWidth: 1, borderColor: BORDER },
  messageAlert: { backgroundColor: '#FDECEC', borderColor: '#F6C6C6' },
  messageText: { flex: 1, fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 22, color: colors.textPrimary },
  messageTextAlert: { fontFamily: fontFamily.arabic[700], color: colors.danger },

  outputs: { gap: spacing.sm },
  output: { padding: spacing.md, borderRadius: radius.md, backgroundColor: PAGE_BACKGROUND, borderWidth: 1, borderColor: BORDER, gap: 6 },
  outputHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  outputLabel: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: palette.navy700 },
  outputText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 23, color: colors.textPrimary },
  outputPending: { color: colors.textSecondary },

  list: { gap: spacing.sm },
  entry: { padding: spacing.md, borderRadius: radius.md, backgroundColor: PAGE_BACKGROUND, borderWidth: 1, borderColor: BORDER, gap: 6 },
  entryTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  pair: { gap: 2, paddingTop: 6 },
  pairDivider: { borderTopWidth: 1, borderTopColor: 'rgba(214, 227, 255, 0.6)' },
  pairLabel: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 12, lineHeight: 18, color: palette.orange700 },
  pairValue: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  deadline: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  deadlineText: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 21, color: colors.textPrimary },
});

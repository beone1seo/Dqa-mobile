import type { IndicativePrice, QuestionnaireAnswer, ServiceMessage, ServiceOption, ServiceQuestion, ServiceQuestionnaireData } from '@/api/catalog';

/**
 * Walking through a service's questions. The questions, answers and paths all come from
 * GET /api/services/<id>/questionnaire; these helpers only follow them, with the backend's rule: an
 * answer that leads to a question already answered ends the flow.
 *
 * `answers` is the path so far, first question first.
 * Keep in sync with the DQA website: src/features/questionnaire/flow.js.
 */

type Flow = ServiceQuestionnaireData;
type Answers = readonly QuestionnaireAnswer[];

export const questionOf = (flow: Flow, id: string | null): ServiceQuestion | null => flow.questions.find((question) => question.id === id) ?? null;

const optionOf = (flow: Flow, answer: QuestionnaireAnswer): ServiceOption | null => questionOf(flow, answer.questionId)?.options.find((option) => option.id === answer.optionId) ?? null;

/** Id of the question asked after `answers`; null when the path ended. */
export function nextQuestionId(flow: Flow, answers: Answers): string | null {
  const last = answers[answers.length - 1];
  if (!last) return flow.startQuestionId;
  const action = optionOf(flow, last)?.action;
  if (action?.type !== 'question') return null;
  return answers.some((answer) => answer.questionId === action.questionId) ? null : action.questionId;
}

/** The longest start of a saved path that still exists in the flow (an admin may have changed it). */
export function validPath(flow: Flow, answers: Answers): QuestionnaireAnswer[] {
  const path: QuestionnaireAnswer[] = [];
  for (const answer of answers) {
    if (nextQuestionId(flow, path) !== answer.questionId || !optionOf(flow, answer)) break;
    path.push(answer);
  }
  return path;
}

/** Questions answered with their chosen answers, for the result screen. */
export const answered = (flow: Flow, answers: Answers): { question: ServiceQuestion; option: ServiceOption }[] =>
  answers.flatMap((answer) => {
    const question = questionOf(flow, answer.questionId);
    const option = optionOf(flow, answer);
    return question && option ? [{ question, option }] : [];
  });

/** Most questions that can still follow `questionId`, itself included (progress bar). */
export function longestPath(flow: Flow, questionId: string | null, known = new Map<string, number>()): number {
  if (!questionId) return 0;
  const seen = known.get(questionId);
  if (seen !== undefined) return seen;
  known.set(questionId, 0); // a question that leads back to itself adds nothing
  const targets = (questionOf(flow, questionId)?.options ?? []).flatMap(({ action }) => (action.type === 'question' ? [action.questionId] : []));
  const length = 1 + Math.max(0, ...targets.map((target) => longestPath(flow, target, known)));
  known.set(questionId, length);
  return length;
}

/** The messages of the given answers, each shown once. */
export function messagesOf(flow: Flow, answers: Answers): ServiceMessage[] {
  const seen = new Set<string>();
  return answered(flow, answers)
    .flatMap(({ option }) => option.blocks)
    .filter((block) => {
      const key = JSON.stringify(block);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** A price the backend returned for an answer (read live from "أسعارنا"); null when there is none. */
export const answerPrice = (option: ServiceOption | null | undefined): IndicativePrice | null => (option?.price && Number(option.price.amount) > 0 ? option.price : null);

/**
 * The chosen answers that carry a price, in path order, for the result step. One entry per answer:
 * prices are never added up (an answer's price is not the service's total).
 */
export const pricedAnswers = (flow: Flow, answers: Answers) =>
  answered(flow, answers).flatMap(({ question, option }) => {
    const price = answerPrice(option);
    return price ? [{ question, option, price }] : [];
  });

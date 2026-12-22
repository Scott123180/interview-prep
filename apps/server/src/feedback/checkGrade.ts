import type { Grade, Highlight, ReportDimension, ReportQuestion, Rubric } from '@interview-prep/shared';
import { AiFailure, type AiUsed } from '../ai/index.ts';
import type { AnsweredQuestion } from './context.ts';
import { findQuote } from './quotes.ts';

export interface CheckedGrade {
  dimensions: ReportDimension[];
  questions: ReportQuestion[];
  quotes: { repaired: number; dropped: number };
}

type Source = AiUsed['provider'];

/** Counts quotes as they are matched against the candidate's answers (D-096). */
function quoteChecker() {
  const tally = { total: 0, repaired: 0, dropped: 0 };
  function exact(quote: string, answers: readonly string[]): string | undefined {
    tally.total += 1;
    for (const answer of answers) {
      const found = findQuote(answer, quote);
      if (found === undefined) continue;
      if (found !== quote) tally.repaired += 1;
      return found;
    }
    tally.dropped += 1;
    return undefined;
  }
  return { tally, exact };
}

const unusable = (source: Source, detail: string) => new AiFailure('invalid_output', source, detail);

function checkDimensions(grade: Grade, rubric: Rubric, exact: (q: string) => string | undefined, source: Source): ReportDimension[] {
  return rubric.dimensions.map((d) => {
    const graded = grade.dimensions.find((g) => g.id === d.id);
    if (!graded) throw unusable(source, `The grade left out the rubric dimension "${d.id}".`);
    const evidence = graded.evidence.flatMap((q) => exact(q) ?? []);
    return { id: d.id, name: d.name, score: graded.score, comment: graded.comment, evidence };
  });
}

function checkQuestions(grade: Grade, answered: readonly AnsweredQuestion[], checker: ReturnType<typeof quoteChecker>, source: Source): ReportQuestion[] {
  return answered.map((q) => {
    const graded = grade.questions.find((g) => g.number === q.number);
    if (!graded) throw unusable(source, `The grade left out answered question ${q.number}.`);
    const highlights = graded.highlights.flatMap((h): Highlight[] => {
      const quote = checker.exact(h.quote, q.answers);
      return quote === undefined ? [] : [{ ...h, quote }];
    });
    return { ...graded, id: q.id, title: q.title, highlights };
  });
}

/** The grade checked against the rubric, the session and the candidate's own words (FR-005, FR-006). */
export function checkGrade(grade: Grade, input: { rubric: Rubric; answered: readonly AnsweredQuestion[] }, source: Source): CheckedGrade {
  const checker = quoteChecker();
  const allAnswers = input.answered.flatMap((q) => q.answers);
  const dimensions = checkDimensions(grade, input.rubric, (quote) => checker.exact(quote, allAnswers), source);
  const questions = checkQuestions(grade, input.answered, checker, source);
  const { total, repaired, dropped } = checker.tally;
  if (dropped * 2 > total) throw unusable(source, `${dropped} of ${total} quotes do not occur in the answers.`);
  return { dimensions, questions, quotes: { repaired, dropped } };
}

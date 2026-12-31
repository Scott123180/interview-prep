import { CODE_COMMENT_MAX, type CodingView, formatClock, type Grade, LANGUAGE_NAMES, MAX_CODE_COMMENTS, type ReportCoding, type RunResult } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';
import { numberedCode, resultsText } from '../practice/codingPrompts.ts';

const CODING_PROMPT_ID = 'grader/coding';
export const INDEPENDENCE_ID = 'independence';
const STATE_LABEL = { done: 'done', current: 'last phase', skipped: 'skipped', upcoming: 'not reached' } as const;

const clip = (text: string, max = CODE_COMMENT_MAX) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The final code: the saved code of the last language, else its starter code. */
export const finalCode = (coding: CodingView) => coding.code[coding.language] ?? coding.problem?.languages[coding.language]?.starter ?? '';
/** The run the report and the grader judge: the final evaluation, else the last run. */
const judgedRun = (coding: CodingView): RunResult | null => coding.final ?? coding.lastRun;

/** The independence score's ceiling: 5 minus the hints used, never below 1 (D-347). */
export const independenceCap = (hints: number) => Math.max(1, 5 - hints);

/** The grader request's `coding` section (FR-020): problem, final code, results with hidden tests, hints, phases; empty for other sessions. */
export async function codingRequest(loader: PromptLoader, coding: CodingView | undefined): Promise<string> {
  if (!coding) return '';
  const run = judgedRun(coding);
  const problem = coding.problem ? `${coding.problem.title}\n\n${coding.problem.statement}` : '(the problem file is gone)';
  const hints = coding.hints.length ? coding.hints.map((h) => `- Hint ${h.rung} at ${formatClock(h.atMs)}: ${h.text}`).join('\n') : '- None';
  const phases = coding.phases.map((p) => `- ${p.name}: ${formatClock(p.usedMs)} used of ${formatClock(p.budgetMs)} (${STATE_LABEL[p.state]}), id ${p.id}`).join('\n');
  return loader.render(CODING_PROMPT_ID, {
    problem,
    language: LANGUAGE_NAMES[coding.language],
    code: numberedCode(finalCode(coding)),
    results: run ? resultsText(run) : 'The tests were never run.',
    hints,
    cap: String(independenceCap(coding.hints.length)),
    nudges: coding.nudges.length ? `The interviewer nudged the candidate after a silence ${coding.nudges.length === 1 ? 'once' : `${coding.nudges.length} times`}, at ${coding.nudges.map(formatClock).join(', ')}.` : 'No silence nudges.',
    phases,
  });
}

/** The report's coding review: final tests, hints, complexity, comments on real lines in order (FR-021), phases. */
export function checkCoding(coding: CodingView, graded: Pick<Grade, 'phases' | 'codeComments' | 'complexity'>): ReportCoding {
  const run = judgedRun(coding);
  const lines = finalCode(coding).replace(/\n$/, '').split('\n').length;
  const phaseComments = new Map((graded.phases ?? []).map((p) => [p.id, p.comment.trim()]));
  return {
    language: coding.language,
    tests: run ? { status: run.status, passed: run.passed, total: run.total, hidden: run.hidden } : null,
    hints: coding.hints.map((h) => ({ rung: h.rung, at: Math.round(h.atMs / 1000), text: h.text })),
    cap: coding.hints.length > 0 ? independenceCap(coding.hints.length) : null,
    complexity: clip((graded.complexity ?? '').trim(), CODE_COMMENT_MAX * 2),
    comments: (graded.codeComments ?? [])
      .map((c) => ({ line: c.line, comment: clip(c.comment.trim()) }))
      .filter((c) => c.line >= 1 && c.line <= lines && c.comment !== '')
      .sort((a, b) => a.line - b.line)
      .slice(0, MAX_CODE_COMMENTS),
    phases: coding.phases.map((p) => ({ id: p.id, name: p.name, budget: Math.round(p.budgetMs / 1000), used: Math.round(p.usedMs / 1000), reached: p.state === 'done' || p.state === 'current', comment: clip(phaseComments.get(p.id) ?? '') })),
  };
}

/** Independence never scores above its cap (D-347); other dimensions are untouched. */
export function capIndependence<D extends { id: string; score: number }>(dimensions: readonly D[], hints: number): D[] {
  const cap = independenceCap(hints);
  return dimensions.map((d) => (d.id === INDEPENDENCE_ID && d.score > cap ? { ...d, score: cap } : d));
}

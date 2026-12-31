import {
  CODING_PHASES,
  type CodingPhaseId,
  type CodingProblemView,
  codingPhaseName,
  FIRST_CODING_PHASE,
  formatClock,
  LANGUAGE_NAMES,
  LANGUAGES,
  type Language,
  nextCodingPhase,
  roundBudgetsMs,
  BASE_CODING_MINUTES,
  type RunResult,
  runSummary,
  type SessionLength,
} from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';
import type { InterviewerPrompts } from './interviewerPrompts.ts';
import type { RoleContext } from './roleContext.ts';
import type { CodingStep } from './steps.ts';

/** The coding interviewer's prompts (`prompts/interviewer/coding*.md`; contracts/files.md). */
export const CODING_SYSTEM_PROMPT_ID = 'interviewer/coding';
const NUDGES_PROMPT_ID = 'interviewer/coding-nudges';
/** The code sent to a model is cut here (code may be up to 100,000 characters). */
const PROMPT_CODE_MAX = 20_000;
const FAILURES_SHOWN = 5;

export interface CodingSetting {
  personaName: string;
  personaDescription: string;
  pushback: string;
  levelName: string;
  levelSummary: string;
  length: SessionLength;
  role?: RoleContext | undefined;
}

/** What changed since the interviewer's last turn (D-343). */
export interface CodingBoard {
  code?: { language: Language; text: string };
  results?: RunResult;
  nudges?: readonly string[];
}

export interface CodingPhaseStatus {
  phase: CodingPhaseId;
  usedMs: number;
  budgetMs: number;
  over: boolean;
  skipped: CodingPhaseId[];
}

export interface CodingAnswer {
  status: CodingPhaseStatus;
  timeLeftMs: number | null;
  board: CodingBoard;
  step: CodingStep;
}

/** Code with right-aligned line numbers ("  3 | return out"), cut for the prompt. */
export function numberedCode(code: string, max = PROMPT_CODE_MAX): string {
  const text = code.length > max ? code.slice(0, max) : code;
  const lines = text.replace(/\n$/, '').split('\n');
  const width = String(lines.length).length;
  const numbered = lines.map((l, i) => `${String(i + 1).padStart(width)} | ${l}`).join('\n');
  return code.length > max ? `${numbered}\n(… ${code.length - max} more characters not shown)` : numbered;
}

/** A run as text for a model: the summary, then the failing visible tests and the output. */
export function resultsText(r: RunResult): string {
  const failing = r.tests.filter((t) => !t.passed).slice(0, FAILURES_SHOWN);
  const lines = [`${r.mode === 'submit' ? 'Submit' : 'Run'} in ${LANGUAGE_NAMES[r.language]}: ${runSummary(r)}`];
  for (const t of failing) lines.push(`- ${t.name}: input ${t.input}; expected ${t.expected}; ${t.error ? `error ${t.error}` : `got ${t.actual ?? 'nothing'}`}`);
  if (r.output.trim()) lines.push(`Printed output (start): ${r.output.trim().slice(0, 300)}`);
  return lines.join('\n');
}

/** The problem as the interviewer and the coach read it: statement, signatures, examples, constraints. */
/** The neutral signature and the languages offered (033), or each language's own signature (021 form). */
function signaturesText(p: CodingProblemView): string {
  const offered = LANGUAGES.filter((l) => p.languages[l]);
  if (p.signature) return `Signature (language-neutral): ${p.signature}\nLanguages offered: ${offered.map((l) => LANGUAGE_NAMES[l]).join(', ')}`;
  return `Signatures:\n${offered.map((l) => `- ${LANGUAGE_NAMES[l]}: ${p.languages[l]!.signature}`).join('\n')}`;
}

export function problemText(p: CodingProblemView): string {
  const examples = p.examples.map((e) => `- ${p.function}(${e.input}) → ${e.expected}`).join('\n');
  const constraints = p.constraints.length ? p.constraints.map((c) => `- ${c}`).join('\n') : '- (none given)';
  return [
    `${p.title}${p.difficulty ? ` (${p.difficulty})` : ''}`,
    p.statement,
    signaturesText(p),
    `Examples:\n${examples}`,
    `Constraints:\n${constraints}`,
  ].join('\n\n');
}

export function createCodingPrompts(loader: PromptLoader, interviewer: Pick<InterviewerPrompts, 'roleContext'>) {
  const budgets = (length: SessionLength) => roundBudgetsMs(CODING_PHASES, BASE_CODING_MINUTES, length);
  const phasesText = (length: SessionLength) => CODING_PHASES.map((p, i) => `${i + 1}. ${p.name} ${formatClock(budgets(length).get(p.id)!)}`).join('\n');

  async function board(parts: CodingBoard): Promise<string> {
    const blocks = [
      parts.code ? await loader.render('interviewer/coding-code', { language: LANGUAGE_NAMES[parts.code.language], code: numberedCode(parts.code.text) }) : '',
      parts.results ? await loader.render('interviewer/coding-results', { results: resultsText(parts.results) }) : '',
      parts.nudges?.length ? await loader.render('interviewer/coding-nudged', { lines: parts.nudges.map((n) => `"${n}"`).join(' ') }) : '',
    ];
    return blocks.filter(Boolean).join('\n\n');
  }

  function instruction(a: CodingAnswer): Promise<string> {
    const next = nextCodingPhase(a.status.phase);
    const nextName = codingPhaseName(next ?? 'wrap-up');
    if (a.step === 'close') return loader.render('interviewer/step-close', { reason: 'The time for this interview is up.' });
    if (a.step === 'coding-wrap-up') return loader.render('interviewer/coding-step-wrap-up');
    if (a.step === 'coding-over') return loader.render('interviewer/coding-step-over', { phase_name: codingPhaseName(a.status.phase), next_phase: nextName });
    return loader.render('interviewer/coding-step', { next_phase: nextName });
  }

  function phaseLine(a: CodingAnswer): Promise<string> {
    return loader.render('interviewer/coding-phase', {
      phase_name: codingPhaseName(a.status.phase),
      phase_used: formatClock(a.status.usedMs),
      phase_budget: formatClock(a.status.budgetMs),
      time_left: a.timeLeftMs === null ? 'no time limit' : formatClock(a.timeLeftMs),
      skipped: a.status.skipped.length ? a.status.skipped.map(codingPhaseName).join(', ') : 'none',
    });
  }

  return {
    system: async (s: CodingSetting) =>
      loader.render(CODING_SYSTEM_PROMPT_ID, {
        persona_name: s.personaName,
        persona_description: s.personaDescription,
        pushback: s.pushback,
        level_name: s.levelName,
        level_summary: s.levelSummary,
        phases: phasesText(s.length),
        role_context: await interviewer.roleContext(s.role, s.levelName),
      }),
    open: (problem: CodingProblemView, length: SessionLength) =>
      loader.render('interviewer/coding-open', { problem: problemText(problem), phase_name: codingPhaseName(FIRST_CODING_PHASE), phase_budget: formatClock(budgets(length).get(FIRST_CODING_PHASE)!) }),
    board,
    afterAnswer: async (answer: string, a: CodingAnswer) =>
      loader.render('interviewer/coding-answer', { answer, phase: await phaseLine(a), board: await board(a.board), instruction: await instruction(a) }),
    /** The silence nudge lines (D-345). */
    nudges: async () => (await loader.render(NUDGES_PROMPT_ID)).split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()),
    hint: (vars: { problem: string; code: string; results: string; prepared: string; rung: number }) =>
      loader.render('coach/coding-hint', { ...vars, rung: String(vars.rung) }),
  };
}

export type CodingPrompts = ReturnType<typeof createCodingPrompts>;

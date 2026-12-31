import { createHash } from 'node:crypto';
import {
  type CodeSaveRequest,
  type CodingFrontMatter,
  CodingPhaseIdSchema,
  type CodingPhaseId,
  type CodingProblem,
  codingPhases,
  FIRST_CODING_PHASE,
  fromRunRecord,
  type HintUse,
  type Language,
  DEFAULT_LANGUAGE,
  LANGUAGE_NAMES,
  LANGUAGES,
  summarizeProblem,
  nextCodingPhase,
  problemView,
  type RoundPhaseChange,
  type RunRequest,
  type RunResult,
  type SessionLength,
  toRunRecord,
} from '@interview-prep/shared';
import { z } from 'zod';
import type { JobAi as LlmJob } from '../ai/index.ts';
import type { CodeRunner } from '../coding/index.ts';
import { type CodingBoard, CODING_SYSTEM_PROMPT_ID, type CodingPhaseStatus, type CodingPrompts, numberedCode, problemText, resultsText } from './codingPrompts.ts';
import { PracticeError } from './errors.ts';
import type { PlannedQuestion, Round } from './round.ts';
import { codingStep, type CodingStep, codingTurnKind } from './steps.ts';
import type { SessionStore } from './store.ts';

/** One call through the coach job for a tailored hint (D-344). */
export const HINT_PROMPT_ID = 'coach/coding-hint';
const HINT_TIMEOUT_MS = 60_000;
const TailoredHintSchema = z.object({ hint: z.string().trim().min(1).max(1500) });
export const HINT_FALLBACK_NOTE = 'The coach could not tailor this hint, so here is the prepared one.';
/** Prepared hints only for rungs 1 and 2 (FR-013). */
const PREPARED_RUNGS = 2;

export interface CodingRoundDeps {
  id: string;
  length: SessionLength;
  question: PlannedQuestion & { difficulty?: string | undefined };
  problem: CodingProblem;
  prompts: CodingPrompts;
  store: Pick<SessionStore, 'writeSolution'>;
  runner: CodeRunner;
  coach: Pick<LlmJob, 'complete'>;
  silenceMs: number;
  now(): number;
}

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const refuse = (code: 'run_busy' | 'no_more_hints' | 'nudge_refused', message: string) => new PracticeError(code, message, 409);

/** A coding round (021) on the round seam: language, code, runs, hints, nudges and phases (data-model.md). */
export function createCodingRound(deps: CodingRoundDeps) {
  const { problem, prompts } = deps;
  const view = problemView(deps.question, summarizeProblem(problem));
  const timeline: RoundPhaseChange<CodingPhaseId>[] = [{ phase: FIRST_CODING_PHASE, atMs: 0 }];
  const code: Partial<Record<Language, string>> = {};
  const hints: HintUse[] = [];
  const nudges: number[] = [];
  let pendingNudges: string[] = [];
  let suggested: CodingPhaseId | null = null;
  let language: Language = problem.languages[DEFAULT_LANGUAGE] ? DEFAULT_LANGUAGE : LANGUAGES.find((l) => problem.languages[l])!;
  let runs = 0;
  let lastRun: RunResult | null = null;
  let final: RunResult | null = null;
  let submitted: string | undefined;
  let running = false;
  let hinting = false;
  let nudgeTurn = 0;
  const sent: { code?: string; results?: string } = {};

  const phase = () => timeline.at(-1)!.phase;
  const currentCode = () => code[language] ?? problem.languages[language]?.starter ?? '';
  const codeKey = () => hashOf(`${language}\n${currentCode()}`);
  const resultsKey = (r: RunResult) => hashOf(JSON.stringify(r));

  function status(elapsedMs: number): CodingPhaseStatus {
    const all = codingPhases(timeline, elapsedMs, deps.length);
    const current = all.find((p) => p.state === 'current')!;
    return { phase: current.id, usedMs: current.usedMs, budgetMs: current.budgetMs, over: current.usedMs > current.budgetMs, skipped: all.filter((p) => p.state === 'skipped').map((p) => p.id) };
  }

  /** The code and results the interviewer has not seen, and the nudges since its last turn (D-343). */
  function board(full: boolean): CodingBoard {
    const parts: CodingBoard = {};
    if (full || codeKey() !== sent.code) parts.code = { language, text: currentCode() };
    if (lastRun && (full || resultsKey(lastRun) !== sent.results)) parts.results = lastRun;
    if (!full && pendingNudges.length) parts.nudges = [...pendingNudges];
    return parts;
  }

  function markSent(parts: CodingBoard): void {
    if (parts.code) sent.code = codeKey();
    if (parts.results) sent.results = resultsKey(parts.results);
    pendingNudges = [];
    suggested = null;
  }

  const round: Round = {
    promptId: CODING_SYSTEM_PROMPT_ID,
    open: () => prompts.open(view, deps.length),
    async afterAnswer(answer, clock) {
      const s = status(clock.elapsedMs);
      const step = codingStep({ timeUp: clock.timeUp, phase: s.phase, over: s.over });
      const parts = board(false);
      const message = await prompts.afterAnswer(answer, { status: s, timeLeftMs: clock.timeLeftMs, board: parts, step });
      return { step, message, commit: () => markSent(parts) };
    },
    turnKind: (step, marker) => codingTurnKind(step as CodingStep | 'open', marker),
    onReply: (kind, marker) => {
      if (marker === 'NEXT_PHASE' && kind === 'follow-up') suggested = nextCodingPhase(phase());
    },
    resumeContext: () => prompts.board(board(true)),
    setPhase(id, atMs) {
      const parsed = CodingPhaseIdSchema.safeParse(id);
      if (!parsed.success) throw new PracticeError('invalid_request', `There is no phase "${id}" in a coding round.`, 400, 'phase');
      if (parsed.data === phase()) return false;
      timeline.push({ phase: parsed.data, atMs: Math.max(atMs, timeline.at(-1)!.atMs) });
      suggested = null;
      return true;
    },
    finish: (elapsedMs) => finalEvaluation(elapsedMs),
    frontMatter: () => ({ coding: frontMatter() }),
    view: (elapsedMs) => ({
      coding: {
        problem: view,
        language,
        code: { ...code },
        phase: phase(),
        phases: codingPhases(timeline, elapsedMs, deps.length),
        suggested,
        hints: [...hints],
        nudges: [...nudges],
        lastRun,
        final,
        running,
        silenceMs: deps.silenceMs,
      },
    }),
  };

  function frontMatter(): CodingFrontMatter {
    return {
      language,
      phase: phase(),
      timeline: timeline.map((t) => ({ phase: t.phase, at_ms: t.atMs })),
      hints: hints.map((h) => ({ rung: h.rung, at_ms: h.atMs, text: h.text, source: h.source })),
      nudges: [...nudges],
      runs,
      ...(lastRun ? { last_run: toRunRecord(lastRun) } : {}),
      ...(final ? { final: toRunRecord(final) } : {}),
    };
  }

  /** Save the code of one language and make it current (FR-006). */
  async function saveCode(request: CodeSaveRequest): Promise<string> {
    if (!problem.languages[request.language]) throw new PracticeError('language_unavailable', `This problem has no ${LANGUAGE_NAMES[request.language]} starter; choose one of its languages.`, 400, 'language');
    await deps.store.writeSolution(deps.id, request.language, request.code);
    code[request.language] = request.code;
    language = request.language;
    return new Date(deps.now()).toISOString();
  }

  async function execute(mode: RunRequest['mode'], lang: Language, text: string, elapsedMs: number, auto: boolean): Promise<RunResult> {
    const hidden = mode === 'submit' ? problem.hidden : [];
    const outcome = await deps.runner.run({ language: lang, code: text, fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden });
    return { ...outcome, mode, atMs: elapsedMs, auto };
  }

  /** Run (examples) or Submit (examples and hidden tests) after saving the code (FR-008, FR-012). */
  async function run(request: RunRequest, elapsedMs: number): Promise<RunResult> {
    if (running) throw refuse('run_busy', 'Your tests are still running.');
    running = true;
    try {
      await saveCode(request);
      const result = await execute(request.mode, request.language, request.code, elapsedMs, false);
      lastRun = result;
      runs += 1;
      if (request.mode === 'submit') {
        final = result;
        submitted = codeKey();
      }
      return result;
    } finally {
      running = false;
    }
  }

  /** All tests on the final code when it changed since the last Submit (FR-019, D-354); never throws. */
  async function finalEvaluation(elapsedMs: number): Promise<void> {
    if (final && submitted === codeKey()) return;
    try {
      final = await execute('submit', language, currentCode(), elapsedMs, true);
      submitted = codeKey();
    } catch (error) {
      console.error('The final evaluation of the code failed', error);
    }
  }

  async function tailored(rung: number, prepared: string): Promise<string> {
    const prompt = await prompts.hint({ problem: problemText(view), code: numberedCode(currentCode()), results: lastRun ? resultsText(lastRun) : 'No tests run yet.', prepared, rung });
    const system = 'You are a concise coding interview coach. Answer only with the JSON the schema asks for.';
    const answer = await deps.coach.complete({ promptId: HINT_PROMPT_ID, system, prompt, schema: TailoredHintSchema, timeoutMs: HINT_TIMEOUT_MS });
    return answer.hint;
  }

  /** Reveal the next rung: prepared for rungs 1-2, tailored by the coach after (FR-013, D-344). */
  async function hint(elapsedMs: number): Promise<{ hint: HintUse; note: string | null }> {
    if (hints.length >= problem.hints.length) throw refuse('no_more_hints', 'All hints are shown.');
    if (hinting) throw refuse('run_busy', 'A hint is on its way.');
    hinting = true;
    try {
      const rung = hints.length + 1;
      const prepared = problem.hints[rung - 1]!;
      let use: HintUse = { rung, atMs: elapsedMs, text: prepared, source: 'prepared' };
      let note: string | null = null;
      if (rung > PREPARED_RUNGS) {
        try {
          use = { ...use, text: await tailored(rung, prepared), source: 'tailored' };
        } catch (error) {
          console.warn('The tailored hint failed; showing the prepared one', error);
          note = HINT_FALLBACK_NOTE;
        }
      }
      hints.push(use);
      return { hint: use, note };
    } finally {
      hinting = false;
    }
  }

  /** The next silence nudge line, or a refusal while tests run or too soon after the last one (FR-014). */
  async function nextNudge(elapsedMs: number): Promise<string> {
    if (running) throw refuse('nudge_refused', 'Your tests are running.');
    const last = nudges.at(-1);
    if (last !== undefined && elapsedMs - last < deps.silenceMs) throw refuse('nudge_refused', 'The interviewer spoke up a moment ago.');
    const lines = await prompts.nudges();
    return lines[nudgeTurn % lines.length] ?? 'What are you thinking right now?';
  }

  function recordNudge(elapsedMs: number, text: string): void {
    nudgeTurn += 1;
    nudges.push(elapsedMs);
    pendingNudges.push(text);
  }

  return { kind: 'coding' as const, round, saveCode, run, hint, nextNudge, recordNudge, isRunning: () => running };
}

export type CodingRound = ReturnType<typeof createCodingRound>;

/** The coding state a session file holds, as `SessionView.coding` (no live session; 021). */
export function codingFromFile(fm: CodingFrontMatter, ctx: { length: SessionLength; elapsedMs: number; code: Partial<Record<Language, string>>; problem: ReturnType<typeof problemView> | null; silenceMs: number }) {
  const timeline = fm.timeline.map((t) => ({ phase: t.phase, atMs: t.at_ms }));
  return {
    problem: ctx.problem,
    language: fm.language,
    code: ctx.code,
    phase: fm.phase,
    phases: codingPhases(timeline, Math.max(ctx.elapsedMs, timeline.at(-1)!.atMs), ctx.length),
    suggested: null,
    hints: fm.hints.map((h) => ({ rung: h.rung, atMs: h.at_ms, text: h.text, source: h.source })),
    nudges: fm.nudges,
    lastRun: fm.last_run ? fromRunRecord(fm.last_run) : null,
    final: fm.final ? fromRunRecord(fm.final) : null,
    running: false,
    silenceMs: ctx.silenceMs,
  };
}

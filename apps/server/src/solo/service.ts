import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type AiUsedInfo,
  CODING_TYPE,
  ENTITY_ID_PATTERN,
  fromRunRecord,
  type Language,
  LANGUAGE_NAMES,
  LANGUAGES,
  type RunResult,
  type SoloCreateRequest,
  type SoloProblemsView,
  type SoloProblemView,
  type SoloRunRequest,
  type SoloSaveRequest,
  type SoloTimer,
  SOLUTION_FILES,
  toRunRecord,
} from '@interview-prep/shared';
import type { AiRuntime, AiUsed } from '../ai/index.ts';
import { isAiFailure } from '../ai/index.ts';
import { type CodeRunner, readCodingProblem } from '../coding/index.ts';
import { referenceFile as defaultReferenceFile } from '../coding/referenceFiles.ts';
import type { ContentLibrary } from '../content/index.ts';
import type { HistoryService } from '../history/index.ts';
import { createSessionStore, PracticeError } from '../practice/index.ts';
import { serialized } from '../questionBank/index.ts';
import { type AttemptFile, readAttempt, renderAttempt } from './file.ts';
import { reviewCode } from './review.ts';
import { attemptSummary, attemptView, offeredLevel, type Problem, problemOfView, problemRow, type SoloAttemptFact } from './view.ts';

export interface SoloServiceOptions {
  content: ContentLibrary;
  history: Pick<HistoryService, 'facts'>;
  /** The plan's target level id, for "Only my level"; undefined without a plan. */
  targetLevel: () => Promise<string | undefined>;
  /** The container runner (033); throws when code cannot run here. */
  runner: () => CodeRunner;
  ai: AiRuntime;
  now?: () => number;
  /** The Python reference of a problem (034); tests point it elsewhere. */
  referenceFile?: (id: string) => string;
}

const SESSION_FILE = 'session.md';
const notFound = (what: string) => new PracticeError('not_found', what, 404);
const conflict = (code: 'run_busy' | 'no_more_hints' | 'submit_first', message: string) => new PracticeError(code, message, 409);
/** The grader setting as a session file records it. */
const aiUsedOf = (used: AiUsed): AiUsedInfo => ({ provider: used.provider as AiUsedInfo['provider'], model: used.model, effort: used.effort });
const readOrNone = (file: string) => readFile(file, 'utf8').catch(() => undefined);

/** Solo coding attempts (036): each a session folder, read and written per request (research R2). */
export function createSoloService(options: SoloServiceOptions) {
  const { content, history, ai } = options;
  const now = options.now ?? Date.now;
  const referenceFile = options.referenceFile ?? defaultReferenceFile;
  const store = createSessionStore(content);
  const grader = ai.forJob('grader');
  const queue = serialized();
  const running = new Set<string>();
  const reviewing = new Set<string>();

  const folderOf = (id: string) => {
    const dir = content.roots().libraryDir;
    if (dir === undefined || !ENTITY_ID_PATTERN.test(id)) throw notFound(`There is no solo attempt "${id}" in your library.`);
    return join(dir, 'sessions', id);
  };

  /** A runnable problem, or 404 / 422 (FR-021). */
  async function problemOf(id: string): Promise<Problem> {
    const question = content.getQuestion(id);
    if (!question || question.category !== CODING_TYPE) throw notFound(`There is no coding problem "${id}" in the question bank.`);
    const coding = await readCodingProblem(question.file);
    if (!coding) throw new PracticeError('not_runnable', `"${question.title}" has no tests yet, so it cannot be solved here.`, 422);
    return { question, coding };
  }

  const problemOrNone = (id: string) => problemOf(id).catch(() => undefined);

  async function readSolutions(folder: string): Promise<Partial<Record<Language, string>>> {
    const read = await Promise.all(LANGUAGES.map(async (l) => [l, await readOrNone(join(folder, SOLUTION_FILES[l]))] as const));
    return Object.fromEntries(read.filter(([, text]) => text !== undefined));
  }

  async function load(id: string): Promise<AttemptFile> {
    const file = join(folderOf(id), SESSION_FILE);
    const text = await readOrNone(file);
    if (text === undefined) throw notFound(`There is no solo attempt "${id}" in your library.`);
    const read = readAttempt(text, file);
    if (read.ok) return read.attempt;
    if (read.issue.field === 'solo') throw notFound(`"${id}" is not a solo coding attempt.`);
    throw new PracticeError('validation_failed', `${read.issue.file}: ${read.issue.field}: ${read.issue.message}`, 422, read.issue.field);
  }

  const write = async (a: AttemptFile, title: string) => store.write(a.id, renderAttempt(a, title));
  const hasReference = (id: string) => stat(referenceFile(id)).then(() => true, () => false);

  async function view(a: AttemptFile, problem?: Problem) {
    const p = problem ?? (await problemOrNone(a.question));
    const [code, exists, reviewAi] = await Promise.all([readSolutions(folderOf(a.id)), hasReference(a.question), grader.setting()]);
    const reference = a.solo.reference_at_ms !== undefined ? ((await readOrNone(referenceFile(a.question))) ?? null) : null;
    return attemptView(a, p, { code, reference, hasReference: exists, reviewAi, running: running.has(a.id) });
  }

  /** Read, change and write one attempt in the queue, so two requests never overwrite each other. */
  function update(id: string, change: (a: AttemptFile, p: Problem) => AttemptFile | Promise<AttemptFile>) {
    return queue(async () => {
      const current = await load(id);
      const problem = await problemOf(current.question);
      const next = await change(current, problem);
      await write(next, problem.question.title);
      return { attempt: next, problem };
    });
  }

  const withTime = (a: AttemptFile, elapsedMs: number): AttemptFile => ({ ...a, solo: { ...a.solo, time_ms: Math.max(a.solo.time_ms, elapsedMs) } });

  function checkLanguage(p: Problem, language: Language): void {
    if (!p.coding.languages[language]) throw new PracticeError('language_unavailable', `This problem has no ${LANGUAGE_NAMES[language]} starter; choose one of its languages.`, 400, 'language');
  }

  async function soloFacts(): Promise<SoloAttemptFact[]> {
    return (await history.facts()).flatMap((f) => (f.solo ? [{ id: f.id, started: f.started, solo: f.solo }] : []));
  }

  /** Solve problems (FR-021, FR-022): every runnable coding problem with its status. */
  async function problems(): Promise<SoloProblemsView> {
    const snapshot = content.snapshot();
    const category = snapshot.taxonomy.categories.find((c) => c.id === CODING_TYPE);
    const runnable = snapshot.questions.filter((q) => q.category === CODING_TYPE && q.coding !== undefined);
    const facts = await soloFacts();
    const nameOf = (sub: string) => category?.subcategories.find((s) => s.id === sub)?.name ?? sub;
    const problems = runnable.map((q) => problemRow(q, { id: q.subcategory, name: nameOf(q.subcategory) }, facts.filter((f) => f.solo.question === q.id)));
    const used = new Set(runnable.map((q) => q.subcategory));
    const patterns = (category?.subcategories ?? []).filter((s) => used.has(s.id)).map((s) => ({ id: s.id, name: s.name }));
    const levelId = await options.targetLevel().catch(() => undefined);
    const level = offeredLevel([...snapshot.scale.tracks.ic.levels, ...snapshot.scale.tracks.em.levels], problems, levelId);
    return { library: content.roots().libraryDir !== undefined, problems, patterns, level };
  }

  /** One problem: its statement, status, earlier attempts and the open attempt it resumes (D-559). */
  async function problem(id: string): Promise<SoloProblemView> {
    const p = await problemOf(id);
    const mine = (await soloFacts()).filter((f) => f.solo.question === id).sort((a, b) => b.started.localeCompare(a.started));
    const open = mine[0] && !mine[0].solo.solved ? await load(mine[0].id) : undefined;
    const category = content.snapshot().taxonomy.categories.find((c) => c.id === CODING_TYPE);
    const pattern = { id: p.question.subcategory, name: category?.subcategories.find((s) => s.id === p.question.subcategory)?.name ?? p.question.subcategory };
    return {
      problem: problemOfView(p),
      pattern,
      whyAsked: p.question.whyAsked ?? null,
      status: mine.some((f) => f.solo.solved) ? 'solved' : mine.length > 0 ? 'attempted' : 'new',
      attempts: mine.map(attemptSummary),
      attempt: open ? await view(open, p) : null,
      library: content.roots().libraryDir !== undefined,
    };
  }

  /** Start an attempt at the first edit or run (FR-034): the folder, the code and the file. */
  async function create(request: SoloCreateRequest) {
    const p = await problemOf(request.question);
    checkLanguage(p, request.language);
    const started = now();
    const { id } = await store.allocate(new Date(started), 'solo', p.question.id);
    const levelId = (await options.targetLevel().catch(() => undefined)) ?? content.snapshot().scale.tracks.ic.levels[0]?.id ?? 'staff';
    const attempt: AttemptFile = {
      id, started: new Date(started).toISOString(), status: 'active', level: levelId, question: p.question.id,
      solo: { language: request.language, timer: request.timer, time_ms: request.elapsedMs, runs: 0, submits: 0, hints: [] },
    };
    await store.writeSolution(id, request.language, request.code);
    await queue(() => write(attempt, p.question.title));
    return view(attempt, p);
  }

  async function save(id: string, request: SoloSaveRequest): Promise<{ savedAt: string }> {
    await update(id, async (a, p) => {
      checkLanguage(p, request.language);
      await store.writeSolution(id, request.language, request.code);
      return withTime({ ...a, solo: { ...a.solo, language: request.language } }, request.elapsedMs);
    });
    return { savedAt: new Date(now()).toISOString() };
  }

  /** Record a run; the first Submit that passes every test solves the attempt (FR-023). */
  function recordRun(a: AttemptFile, result: RunResult, elapsedMs: number): AttemptFile {
    const solo = { ...a.solo, runs: a.solo.runs + 1, last_run: toRunRecord(result) };
    if (result.mode !== 'submit') return withTime({ ...a, solo }, elapsedMs);
    const submits = a.solo.submits + 1;
    const passed = result.status === 'completed' && result.passed === result.total && result.hidden !== null && result.hidden.passed === result.hidden.total;
    const time = Math.max(a.solo.time_ms, elapsedMs);
    const solved = a.solo.solved ?? (passed ? { at_ms: time, language: result.language, first_submit: submits === 1, passed: result.passed, total: result.total, hidden_passed: result.hidden!.passed, hidden_total: result.hidden!.total } : undefined);
    return withTime({ ...a, status: solved ? 'completed' : a.status, solo: { ...solo, submits, last_submit: toRunRecord(result), ...(solved ? { solved } : {}) } }, elapsedMs);
  }

  /** Run tests (examples) or Submit (examples and hidden tests) in a container (FR-035). */
  async function run(id: string, request: SoloRunRequest) {
    if (running.has(id)) throw conflict('run_busy', 'Your tests are still running.');
    running.add(id);
    try {
      const { problem: p } = await update(id, async (a, prob) => {
        checkLanguage(prob, request.language);
        await store.writeSolution(id, request.language, request.code);
        return withTime({ ...a, solo: { ...a.solo, language: request.language } }, request.elapsedMs);
      });
      const hidden = request.mode === 'submit' ? p.coding.hidden : [];
      const outcome = await options.runner().run({ language: request.language, code: request.code, fn: p.coding.function, signature: p.coding.signature, compare: p.coding.compare, examples: p.coding.examples, hidden });
      const result: RunResult = { ...outcome, mode: request.mode, atMs: request.elapsedMs, auto: false };
      const { attempt } = await update(id, (a) => recordRun(a, result, request.elapsedMs));
      running.delete(id);
      return { result, attempt: await view(attempt, p) };
    } finally {
      running.delete(id);
    }
  }

  /** The next prepared hint (D-561); no score (FR-028). */
  async function hint(id: string, elapsedMs: number) {
    const { attempt, problem: p } = await update(id, (a, prob) => {
      const rung = a.solo.hints.length + 1;
      const text = prob.coding.hints[rung - 1];
      if (text === undefined) throw conflict('no_more_hints', 'All hints are shown.');
      return withTime({ ...a, solo: { ...a.solo, hints: [...a.solo.hints, { rung, at_ms: Math.max(a.solo.time_ms, elapsedMs), text }] } }, elapsedMs);
    });
    return view(attempt, p);
  }

  /** Show approach: the whole ladder and the reference complexity, recorded once (FR-028). */
  async function approach(id: string, elapsedMs: number) {
    const { attempt, problem: p } = await update(id, (a) => withTime({ ...a, solo: { ...a.solo, approach_at_ms: a.solo.approach_at_ms ?? Math.max(a.solo.time_ms, elapsedMs) } }, elapsedMs));
    return view(attempt, p);
  }

  /** The Python reference, only after a Submit, recorded (FR-032, D-558 answer 3). */
  async function reference(id: string, elapsedMs: number) {
    const current = await load(id);
    if (current.solo.submits === 0) throw conflict('submit_first', 'Submit once before you look at the reference solution.');
    if (!(await hasReference(current.question))) throw notFound('This problem has no reference solution.');
    const { attempt, problem: p } = await update(id, (a) => withTime({ ...a, solo: { ...a.solo, reference_at_ms: a.solo.reference_at_ms ?? Math.max(a.solo.time_ms, elapsedMs) } }, elapsedMs));
    return view(attempt, p);
  }

  /** Review my solution: one grader call on the current code, saved with the attempt (FR-031). */
  async function review(id: string) {
    const current = await load(id);
    if (current.solo.submits === 0) throw conflict('submit_first', 'Submit once, then ask for a review.');
    if (reviewing.has(id)) throw conflict('run_busy', 'A review is on its way.');
    reviewing.add(id);
    try {
      const p = await problemOf(current.question);
      const code = (await readSolutions(folderOf(id)))[current.solo.language] ?? '';
      const lastRun = current.solo.last_run;
      const answer = await reviewCode(grader, ai.prompts, { problem: problemOfView(p), language: current.solo.language, code, run: lastRun ? fromRunRecord(lastRun) : null, complexity: p.coding.complexity }).catch((error: unknown) => {
        if (isAiFailure(error)) throw new PracticeError('ai_failed', `The review could not be written: ${error.userMessage}`, 502);
        throw error;
      });
      const used = await grader.setting();
      const at = new Date(now()).toISOString();
      const { attempt } = await update(id, (a) => ({ ...a, solo: { ...a.solo, review: { ...answer, at, ai: aiUsedOf(used) } } }));
      return view(attempt, p);
    } finally {
      reviewing.delete(id);
    }
  }

  async function timer(id: string, choice: SoloTimer) {
    const { attempt, problem: p } = await update(id, (a) => ({ ...a, solo: { ...a.solo, timer: choice } }));
    return view(attempt, p);
  }

  return { problems, problem, create, save, run, hint, approach, reference, review, timer, attempt: async (id: string) => view(await load(id)) };
}

export type SoloService = ReturnType<typeof createSoloService>;

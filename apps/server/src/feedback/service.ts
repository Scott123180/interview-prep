import { readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { type FeedbackReport, type FeedbackView, type Grade, type GradeEvent, GradeSchema, type GradingStep, type SessionView, type TurnFailure } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { type Channel, createChannel, PracticeError, type PracticeService } from '../practice/index.ts';
import { writeFileAtomic } from '../questionBank/index.ts';
import { checkGrade, type CheckedGrade } from './checkGrade.ts';
import type { RoleValues } from './companyValues.ts';
import { type GradingContext, gradingContext } from './context.ts';
import { FEEDBACK_FILE, type FeedbackRead, readFeedbackText, renderFeedbackFile } from './feedbackFile.ts';
import { createGraderPrompts, GRADER_PROMPT_ID } from './graderPrompts.ts';
import { capGrade } from './limits.ts';
import { capIndependence, checkCoding } from './codingReview.ts';
import { checkDesign } from './designReview.ts';
import { checkStoryPoints, type GradingStory } from './storyPoints.ts';
import { rateSmallTalk, smallTalkContext } from './smallTalk.ts';
import { createAnswerNotes } from './answerNotes.ts';

/** One grader call may take minutes at high effort (D-094). */
export const GRADING_TIMEOUT_MS = 300_000;

export interface FeedbackServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  /** Reads sessions (live or from `session.md`) as 006 views. */
  practice: Pick<PracticeService, 'get' | 'saveAnswerNote'>;
  /** A role's accepted company values (018, D-296); undefined when the role or its values are gone. */
  roleValues?: (slug: string) => Promise<RoleValues | undefined>;
  /** A rehearsed story's key points (019); undefined when the story is gone. */
  story?: (slug: string) => Promise<GradingStory | undefined>;
  now?: () => number;
}

interface Running {
  step: GradingStep;
  subscribers: Set<Channel<GradeEvent>>;
  done: Promise<void>;
}

const fileOf = (session: SessionView) => join(dirname(session.file), FEEDBACK_FILE);

async function readReport(file: string): Promise<FeedbackRead | undefined> {
  const text = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  return text === undefined ? undefined : readFeedbackText(text, file);
}

function toFailure(error: unknown): TurnFailure {
  if (isAiFailure(error)) {
    console.warn(`Grading failed (${error.source}, ${error.kind}): ${error.detail}`);
    return { kind: error.kind, message: error.userMessage, ...(error.detail ? { detail: error.detail.slice(0, 500) } : {}) };
  }
  console.error(error);
  return { kind: 'crashed', message: `Grading could not finish: ${error instanceof Error ? error.message : String(error)}` };
}

/** Asked or reported question ids gone from the content, once each (008 hides links to them). */
const missingIds = (ids: readonly string[], known: ReadonlyMap<string, unknown>) => [...new Set(ids)].filter((id) => !known.has(id));

function stateOf(running: Running | undefined, read: FeedbackRead | undefined): FeedbackView['state'] {
  if (running) return 'grading';
  if (!read) return 'none';
  return read.ok ? 'ready' : 'invalid';
}

/** Grading sessions and reading their reports (contracts/api.md, D-097). */
export function createFeedbackService(options: FeedbackServiceOptions) {
  const { content, ai, practice } = options;
  const now = options.now ?? Date.now;
  const grader = ai.forJob('grader');
  const prompts = createGraderPrompts(ai.prompts);
  const runs = new Map<string, Running>();
  const failures = new Map<string, TurnFailure>();
  /** Grades between their request and their start (reading the session); a delete must wait for these too. */
  const starting = new Map<string, number>();
  const answerNotes = createAnswerNotes({ content: () => content.snapshot(), grader, prompts: ai.prompts, practice });

  async function viewOf(session: SessionView): Promise<FeedbackView> {
    const snapshot = content.snapshot();
    const ctx = gradingContext(session, snapshot);
    const [read, setting] = await Promise.all([readReport(fileOf(session)), grader.setting()]);
    const running = runs.get(session.id);
    const report = read?.ok ? read.report : null;
    return {
      session,
      file: fileOf(session),
      state: stateOf(running, read),
      step: running?.step ?? null,
      report,
      issue: read && !read.ok ? read.issue : null,
      failure: failures.get(session.id) ?? null,
      blocked: ctx.blocked?.message ?? null,
      rubric: ctx.rubric ? { id: ctx.rubric.id, name: ctx.rubric.name } : null,
      grader: setting,
      missingQuestions: missingIds([...session.questions.map((q) => q.id), ...(report?.questions ?? []).map((q) => q.id)], snapshot.questionsById),
    };
  }

  /** One grader call, trimmed to the report's limits and checked (FR-005, FR-006; 026). */
  async function attempt(ctx: GradingContext, request: { system: string; prompt: string }, step: (s: GradingStep) => void) {
    const setting = await grader.setting();
    const graded = capGrade(await grader.complete({ promptId: GRADER_PROMPT_ID, ...request, schema: GradeSchema, timeoutMs: GRADING_TIMEOUT_MS }));
    step('checking');
    const checked = checkGrade(graded, { rubric: ctx.rubric!, answered: ctx.answered }, setting.provider);
    return { setting, graded, checked };
  }

  /** An unusable answer is asked for once more (026, D-442); other failures end the grade. */
  async function gradeOnce(ctx: GradingContext, request: { system: string; prompt: string }, step: (s: GradingStep) => void) {
    try {
      return await attempt(ctx, request, step);
    } catch (error) {
      if (!isAiFailure(error) || error.kind !== 'invalid_output') throw error;
      console.warn(`Grading answer unusable, asking again (${error.source}): ${error.detail}`);
      step('retrying');
      return attempt(ctx, request, step);
    }
  }

  /** Prompts → a grader call (once more after an unusable answer) → checks; returns the report to save. */
  async function produce(ctx: GradingContext, step: (s: GradingStep) => void): Promise<FeedbackReport> {
    const [system, prompt] = await Promise.all([prompts.system(), prompts.request(ctx)]);
    step('grading');
    // The small talk is rated alongside, in its own request: the main grade never sees it (028, D-467).
    const talk = smallTalkContext(ctx.view, content.snapshot().rubrics);
    const [main, smallTalk] = await Promise.all([gradeOnce(ctx, { system, prompt }, step), talk ? rateSmallTalk(grader, ai.prompts, talk) : undefined]);
    const report = reportOf(ctx, main.setting, main.graded, main.checked);
    return smallTalk ? { ...report, smallTalk } : report;
  }

  function reportOf(ctx: GradingContext, setting: FeedbackReport['ai'], graded: Grade, checked: CheckedGrade): FeedbackReport {
    const rubric = ctx.rubric!;
    const level = { id: ctx.level.id, name: ctx.level.name };
    const gradedAt = new Date(now()).toISOString();
    const values = ctx.values ? { values: { company: ctx.values.company, names: ctx.values.values.map((v) => v.name) } } : {};
    const story = ctx.story ? { story: checkStoryPoints(ctx.story, graded.storyPoints) } : {};
    const design = ctx.view.design ? { design: checkDesign(ctx.view.design, graded) } : {};
    const coding = ctx.view.coding ? { coding: checkCoding(ctx.view.coding, graded) } : {};
    if (ctx.view.coding) checked.dimensions = capIndependence(checked.dimensions, ctx.view.coding.hints.length);
    return { session: ctx.view.id, graded: gradedAt, level, rubric: { id: rubric.id, name: rubric.name }, ai: setting, signal: graded.signal, summary: graded.summary, ...checked, ...values, ...story, ...design, ...coding, nextSteps: graded.nextSteps };
  }

  /** The grading task: runs to its end whatever happens to its readers (FR-008). */
  async function run(ctx: GradingContext, file: string, running: Running): Promise<void> {
    const id = ctx.view.id;
    const broadcast = (event: GradeEvent) => running.subscribers.forEach((c) => c.push(event));
    let failure: TurnFailure | undefined;
    try {
      const report = await produce(ctx, (step) => {
        running.step = step;
        broadcast({ type: 'step', step });
      });
      running.step = 'saving';
      broadcast({ type: 'step', step: 'saving' });
      // A session deleted meanwhile (008) must not come back as a folder holding only feedback.md.
      if (!(await stat(ctx.view.file).catch(() => undefined))) throw new Error('the session was deleted while it was being graded.');
      await writeFileAtomic(file, renderFeedbackFile(report, ctx.view.labels.type));
    } catch (error) {
      failure = toFailure(error);
      failures.set(id, failure);
    }
    runs.delete(id);
    try {
      const feedback = await viewOf(ctx.view);
      broadcast(failure ? { type: 'failure', failure, feedback } : { type: 'done', feedback });
    } catch (error) {
      // Nobody awaits this task: a rejection here would be unhandled. Readers reload the view instead.
      console.error(error);
    } finally {
      running.subscribers.forEach((c) => c.close());
    }
  }

  function subscribe(running: Running): AsyncIterable<GradeEvent> {
    const channel = createChannel<GradeEvent>();
    channel.push({ type: 'step', step: running.step });
    running.subscribers.add(channel);
    return channel;
  }

  function start(ctx: GradingContext, file: string): Running {
    const running: Running = { step: 'preparing', subscribers: new Set(), done: Promise.resolve() };
    runs.set(ctx.view.id, running);
    failures.delete(ctx.view.id);
    running.done = run(ctx, file, running);
    return running;
  }

  /** Start grading, or join the running grade (FR-011: an existing report needs `replace`). */
  async function grade(id: string, replace: boolean): Promise<AsyncIterable<GradeEvent>> {
    const joined = runs.get(id);
    if (joined) return subscribe(joined);
    starting.set(id, (starting.get(id) ?? 0) + 1);
    try {
      const session = await practice.get(id);
      const role = session.setup.role ? await options.roleValues?.(session.setup.role.slug) : undefined;
      const story = session.setup.story ? await options.story?.(session.setup.story.slug).catch(() => undefined) : undefined;
      const ctx = gradingContext(session, content.snapshot(), role, story);
      if (ctx.blocked) throw new PracticeError(ctx.blocked.code, ctx.blocked.message, 409);
      const file = fileOf(session);
      if (!replace && (await readReport(file)) !== undefined) {
        throw new PracticeError('report_exists', 'This session already has a report. Confirm to grade it again.', 409);
      }
      const running = runs.get(id) ?? start(ctx, file);
      return subscribe(running);
    } finally {
      const left = (starting.get(id) ?? 1) - 1;
      if (left > 0) starting.set(id, left);
      else starting.delete(id);
    }
  }

  /** Before the session's folder is deleted: refuse while grading, forget the last failure (D-112). */
  function release(id: string): void {
    if (runs.has(id) || starting.has(id)) throw new PracticeError('session_busy', 'This session is being graded. Delete it once grading finishes.', 409);
    failures.delete(id);
  }

  return {
    view: async (id: string) => viewOf(await practice.get(id)),
    grade,
    /** A note on one answer of a running session with notes after each answer (029). */
    note: answerNotes.note,
    release,
    /** Resolves when no grade of this session is running (tests, shutdown). */
    idle: async (id: string) => runs.get(id)?.done,
  };
}

export type FeedbackService = ReturnType<typeof createFeedbackService>;

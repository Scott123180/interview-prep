import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { type FeedbackReport, type FeedbackView, type GradeEvent, GradeSchema, type GradingStep, type SessionView, type TurnFailure } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { type Channel, createChannel, PracticeError, type PracticeService } from '../practice/index.ts';
import { writeFileAtomic } from '../questionBank/index.ts';
import { checkGrade } from './checkGrade.ts';
import { type GradingContext, gradingContext } from './context.ts';
import { FEEDBACK_FILE, type FeedbackRead, readFeedbackText, renderFeedbackFile } from './feedbackFile.ts';
import { createGraderPrompts, GRADER_PROMPT_ID } from './graderPrompts.ts';

/** One grader call may take minutes at high effort (D-094). */
export const GRADING_TIMEOUT_MS = 300_000;

export interface FeedbackServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  /** Reads sessions (live or from `session.md`) as 006 views. */
  practice: Pick<PracticeService, 'get'>;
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
    return { kind: error.kind, message: error.userMessage };
  }
  console.error(error);
  return { kind: 'crashed', message: `Grading could not finish: ${error instanceof Error ? error.message : String(error)}` };
}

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
      missingQuestions: (report?.questions ?? []).filter((q) => !snapshot.questionsById.has(q.id)).map((q) => q.id),
    };
  }

  /** Prompts → one grader call → checks; returns the report to save. */
  async function produce(ctx: GradingContext, step: (s: GradingStep) => void): Promise<FeedbackReport> {
    const [system, prompt] = await Promise.all([prompts.system(), prompts.request(ctx)]);
    step('grading');
    const setting = await grader.setting();
    const graded = await grader.complete({ promptId: GRADER_PROMPT_ID, system, prompt, schema: GradeSchema, timeoutMs: GRADING_TIMEOUT_MS });
    step('checking');
    const rubric = ctx.rubric!;
    const checked = checkGrade(graded, { rubric, answered: ctx.answered }, setting.provider);
    const level = { id: ctx.level.id, name: ctx.level.name };
    const gradedAt = new Date(now()).toISOString();
    return { session: ctx.view.id, graded: gradedAt, level, rubric: { id: rubric.id, name: rubric.name }, ai: setting, signal: graded.signal, summary: graded.summary, ...checked, nextSteps: graded.nextSteps };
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
    const session = await practice.get(id);
    const ctx = gradingContext(session, content.snapshot());
    if (ctx.blocked) throw new PracticeError(ctx.blocked.code, ctx.blocked.message, 409);
    const file = fileOf(session);
    if (!replace && (await readReport(file)) !== undefined) {
      throw new PracticeError('report_exists', 'This session already has a report. Confirm to grade it again.', 409);
    }
    const running = runs.get(id) ?? start(ctx, file);
    return subscribe(running);
  }

  return {
    view: async (id: string) => viewOf(await practice.get(id)),
    grade,
    /** Resolves when no grade of this session is running (tests, shutdown). */
    idle: async (id: string) => runs.get(id)?.done,
  };
}

export type FeedbackService = ReturnType<typeof createFeedbackService>;

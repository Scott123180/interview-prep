import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, displayArgs, displayValue, HistoryListSchema, resultMatches, SoloAttemptViewSchema, SoloProblemsViewSchema, SoloProblemViewSchema, SoloRunResponseSchema, TrendsViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import type { CodeRunner } from '../coding/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const REVIEW = { summary: 'Correct and linear.', verdict: 'correct', complexity: { time: 'O(1)', space: 'O(1)', matches: true, note: '' }, comments: [{ line: 2, text: 'Name it total.' }, { line: 99, text: 'No such line.' }] };
const SCRIPT: FakeScript = { complete: { 'grader/solo-review': REVIEW } };

const coding = {
  signature: 'add(a: int, b: int) -> int',
  examples: [{ args: [1, 2], expected: 3 }],
  hidden: [{ args: [0, 0], expected: 0 }, { args: [-1, 5], expected: 4 }],
  hints: ['Use the plus operator.', 'Return a + b.', 'return a + b'],
  complexity: { time: 'O(1)', space: 'O(1)' },
};

/** Runs `add` without a container: `a - b` in the code fails, anything else passes (the real runner has its own tests). */
const fakeRunner: CodeRunner = {
  run: async (input) => {
    const all = [...input.examples, ...input.hidden];
    const value = (args: unknown[]) => (input.code.includes('a - b') ? (args[0] as number) - (args[1] as number) : (args[0] as number) + (args[1] as number));
    const results = all.map((t, i) => ({ name: `Example ${i + 1}`, input: displayArgs(t.args), expected: displayValue(t.expected), actual: displayValue(value(t.args)), passed: resultMatches(value(t.args), t.expected, input.compare), stdout: '', error: null, ms: 1 }));
    const visible = results.slice(0, input.examples.length);
    const hidden = results.slice(input.examples.length);
    return { language: input.language, status: 'completed', message: null, tests: visible, passed: visible.filter((t) => t.passed).length, total: visible.length, hidden: input.hidden.length ? { passed: hidden.filter((t) => t.passed).length, total: hidden.length } : null, output: '', durationMs: 5 };
  },
};

async function setupApp(script: FakeScript = SCRIPT) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] }, { id: 'coding', name: 'Coding', subcategories: [{ id: 'math', name: 'Math' }, { id: 'graphs', name: 'Graphs' }, { id: 'trees', name: 'Trees' }] }] }),
    'questions/k1.md': questionMd({ id: 'k1', title: 'Add two numbers', category: 'coding', subcategory: 'math', difficulty: 'easy', levels: ['staff'], why_asked: 'Warm-up.', coding }, 'Return the sum of a and b.'),
    'questions/k2.md': questionMd({ id: 'k2', title: 'Add on a graph', category: 'coding', subcategory: 'graphs', difficulty: 'medium', coding }, 'Return the sum.'),
    'questions/k3.md': questionMd({ id: 'k3', title: 'No tests yet', category: 'coding', subcategory: 'math' }, 'Talk it through.'),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/coding-two-payments.md': questionMd({ id: 'coding-two-payments', title: 'Two payments', category: 'coding', subcategory: 'trees', coding }, 'Add.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: script });
  const now = Date.UTC(2026, 11, 22, 9, 0);
  const app = createApp({ env: { PATH: process.env.PATH }, homeDir: dir, content, ai, practice: { now: () => now, random: () => 0 }, coding: { runner: fakeRunner } });
  return { app, ai, libraryDir };
}

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const send = (app: App, method: string, path: string, body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const GOOD = 'def add(a, b):\n    return a + b\n';
const BAD = 'def add(a, b):\n    return a - b\n';

async function start(app: App, code = GOOD, question = 'k1') {
  const res = await send(app, 'POST', '/api/solo/attempts', { question, language: 'python', code, timer: 'off', elapsedMs: 1000 });
  expect(res.status).toBe(201);
  return SoloAttemptViewSchema.parse(await res.json());
}
const run = async (app: App, id: string, mode: 'run' | 'submit', code = GOOD, elapsedMs = 60_000) => {
  const res = await send(app, 'POST', `/api/solo/attempts/${id}/run`, { mode, language: 'python', code, elapsedMs });
  expect(res.status).toBe(200);
  return SoloRunResponseSchema.parse(await res.json());
};

describe('Solve problems list', () => {
  it('lists runnable coding problems only, with patterns that have problems and no level without a plan', async () => {
    const { app } = await setupApp();
    const view = SoloProblemsViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems')).json());
    expect(view.problems.map((p) => [p.id, p.pattern.name, p.status, p.difficulty]).sort()).toEqual([['coding-two-payments', 'Trees', 'new', null], ['k1', 'Math', 'new', 'easy'], ['k2', 'Graphs', 'new', 'medium']]);
    expect(view.patterns).toEqual([{ id: 'math', name: 'Math' }, { id: 'graphs', name: 'Graphs' }, { id: 'trees', name: 'Trees' }]);
    expect(view.level).toBeNull();
  });

  it('marks a problem attempted after an attempt and solved after a passing Submit, with the best time', async () => {
    const { app } = await setupApp();
    const attempt = await start(app, BAD);
    let rows = SoloProblemsViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems')).json()).problems;
    expect(rows.find((r) => r.id === 'k1')).toMatchObject({ status: 'attempted', last: { language: 'python' }, best: null });
    await run(app, attempt.id, 'submit', GOOD, 120_000);
    rows = SoloProblemsViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems')).json()).problems;
    expect(rows.find((r) => r.id === 'k1')).toMatchObject({ status: 'solved', best: { ms: 120_000, hints: 0 } });
  });
});

describe('an attempt', () => {
  it('saves nothing until the first edit or run, then writes the session folder (FR-034)', async () => {
    const { app, libraryDir } = await setupApp();
    const before = SoloProblemViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems/k1')).json());
    expect(before).toMatchObject({ status: 'new', attempts: [], attempt: null, whyAsked: 'Warm-up.', pattern: { name: 'Math' } });
    const attempt = await start(app);
    expect(attempt.id).toBe('2026-12-22-solo-k1');
    const file = await readFile(join(libraryDir, 'sessions', attempt.id, 'session.md'), 'utf8');
    expect(file).toContain('type: solo-coding');
    expect(file).not.toContain('persona');
    expect(await readFile(join(libraryDir, 'sessions', attempt.id, 'solution.py'), 'utf8')).toBe(GOOD);
  });

  it('keeps the largest time it was sent and the code per language (D-562)', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    await send(app, 'PUT', `/api/solo/attempts/${attempt.id}/code`, { language: 'typescript', code: 'x', elapsedMs: 90_000 });
    await send(app, 'PUT', `/api/solo/attempts/${attempt.id}/code`, { language: 'typescript', code: 'y', elapsedMs: 30_000 });
    const view = SoloAttemptViewSchema.parse(await (await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).json());
    expect(view).toMatchObject({ timeMs: 90_000, language: 'typescript', code: { python: GOOD, typescript: 'y' } });
  });

  it('runs the examples, then a passing Submit solves it on the first Submit and completes the file', async () => {
    const { app } = await setupApp();
    const attempt = await start(app, BAD);
    const ran = await run(app, attempt.id, 'run', BAD);
    expect(ran.result).toMatchObject({ mode: 'run', passed: 0, total: 1, hidden: null });
    expect(ran.attempt).toMatchObject({ runs: 1, submits: 0, result: 'not-solved', unlocked: false, allHints: [], complexity: null });
    const failed = await run(app, attempt.id, 'submit', BAD);
    expect(failed.attempt).toMatchObject({ status: 'active', submits: 1, solved: null, unlocked: true, complexity: { time: 'O(1)' } });
    expect(failed.attempt.allHints).toHaveLength(3);
    const passed = await run(app, attempt.id, 'submit', GOOD, 300_000);
    expect(passed.attempt).toMatchObject({ status: 'completed', result: 'solved', solved: { atMs: 300_000, firstSubmit: false, hiddenPassed: 2, hiddenTotal: 2 } });
  });

  it('resumes the newest unsolved attempt, and starts fresh after a solve (D-559)', async () => {
    const { app } = await setupApp();
    const open = await start(app, BAD);
    const resumed = SoloProblemViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems/k1')).json());
    expect(resumed.attempt?.id).toBe(open.id);
    await run(app, open.id, 'submit');
    const after = SoloProblemViewSchema.parse(await (await send(app, 'GET', '/api/solo/problems/k1')).json());
    expect(after).toMatchObject({ status: 'solved', attempt: null });
    expect(after.attempts).toEqual([expect.objectContaining({ id: open.id, result: 'solved', hidden: { passed: 2, total: 2 } })]);
  });

  it('shows prepared hints one at a time, then refuses (D-561)', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    for (let i = 0; i < 3; i += 1) expect((await send(app, 'POST', `/api/solo/attempts/${attempt.id}/hints`, { elapsedMs: 10_000 })).status).toBe(200);
    const view = SoloAttemptViewSchema.parse(await (await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).json());
    expect(view.hints.map((h) => h.text)).toEqual(coding.hints);
    const refused = await send(app, 'POST', `/api/solo/attempts/${attempt.id}/hints`, {});
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('no_more_hints');
  });

  it('Show approach opens the whole ladder and the complexity without counting hints', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    const view = SoloAttemptViewSchema.parse(await (await send(app, 'POST', `/api/solo/attempts/${attempt.id}/approach`, { elapsedMs: 5000 })).json());
    expect(view).toMatchObject({ approachAtMs: 5000, unlocked: true, hints: [], complexity: { time: 'O(1)', space: 'O(1)' } });
    expect(view.allHints).toEqual(coding.hints);
  });

  it('refuses a language the problem has no starter for, and unknown or untestable problems', async () => {
    const { app } = await setupApp();
    expect((await send(app, 'GET', '/api/solo/problems/nope')).status).toBe(404);
    const untested = await send(app, 'GET', '/api/solo/problems/k3');
    expect(untested.status).toBe(422);
    expect((await errorOf(untested)).code).toBe('not_runnable');
    expect((await send(app, 'GET', '/api/solo/problems/c1')).status).toBe(404);
    expect((await send(app, 'GET', '/api/solo/attempts/2026-01-01-nothing')).status).toBe(404);
  });

  it('is not an interview: the practice session routes refuse it', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    const res = await send(app, 'GET', `/api/sessions/${attempt.id}`);
    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('not_interview');
  });
});

describe('reference and review', () => {
  it('refuses the reference and the review before a Submit', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    for (const path of ['reference', 'review']) {
      const res = await send(app, 'POST', `/api/solo/attempts/${attempt.id}/${path}`, {});
      expect(res.status).toBe(409);
      expect((await errorOf(res)).code).toBe('submit_first');
    }
  });

  it('says there is no reference for a problem without a reference file', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    await run(app, attempt.id, 'submit', BAD);
    const res = await send(app, 'POST', `/api/solo/attempts/${attempt.id}/reference`, { elapsedMs: 1 });
    expect(res.status).toBe(404);
    expect(SoloAttemptViewSchema.parse(await (await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).json()).hasReference).toBe(false);
  });

  it('reviews the current code with the grader job, saves it and drops comments on missing lines', async () => {
    const { app, ai } = await setupApp();
    const attempt = await start(app);
    await run(app, attempt.id, 'submit');
    const res = await send(app, 'POST', `/api/solo/attempts/${attempt.id}/review`, {});
    expect(res.status).toBe(200);
    const view = SoloAttemptViewSchema.parse(await res.json());
    expect(view.review).toMatchObject({ summary: 'Correct and linear.', verdict: 'correct', comments: [{ line: 2, text: 'Name it total.' }], ai: { provider: 'fake' } });
    expect(view.reviewAi).toMatchObject({ provider: 'fake', effort: 'high' });
    const call = ai.fake!.calls.find((c) => c.promptId === 'grader/solo-review');
    expect(call?.prompt).toContain('Return the sum of a and b.');
    expect(call?.prompt).toContain('2 | ');
    expect(call?.prompt).toContain('time O(1), space O(1)');
    const again = SoloAttemptViewSchema.parse(await (await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).json());
    expect(again.review?.summary).toBe('Correct and linear.');
  });

  it('saves nothing when the review fails', async () => {
    const { app } = await setupApp({ complete: { 'grader/solo-review': { fail: 'timeout' } } });
    const attempt = await start(app);
    await run(app, attempt.id, 'submit');
    const res = await send(app, 'POST', `/api/solo/attempts/${attempt.id}/review`, {});
    expect(res.status).toBe(502);
    expect((await errorOf(res)).code).toBe('ai_failed');
    expect(SoloAttemptViewSchema.parse(await (await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).json()).review).toBeNull();
  });
});

describe('the record', () => {
  it('lists the attempt in History as Solo coding with its result, and on Trends', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    await run(app, attempt.id, 'submit');
    const list = HistoryListSchema.parse(await (await send(app, 'GET', '/api/history')).json());
    expect(list.sessions[0]).toMatchObject({ id: attempt.id, type: { name: 'Solo coding' }, status: 'completed', solo: { problem: 'Add two numbers', result: 'solved' } });
    const trends = TrendsViewSchema.parse(await (await send(app, 'GET', '/api/trends')).json());
    expect(trends.solo).toMatchObject({ attempts: 1, solved: 1, byPattern: [{ name: 'Math', solved: 1 }], firstSubmitRate: 1 });
  });

  it('can be deleted from History', async () => {
    const { app } = await setupApp();
    const attempt = await start(app);
    expect((await send(app, 'DELETE', `/api/sessions/${attempt.id}`)).status).toBe(200);
    expect((await send(app, 'GET', `/api/solo/attempts/${attempt.id}`)).status).toBe(404);
  });
});

describe('the Python reference (D-558 answer 3)', () => {
  // A question whose id has a reference file in the repo (034), so the real reference folder is read.
  const ID = 'coding-two-payments';

  it('shows it after a Submit, records the time and marks a later solve as solved with help', async () => {
    const { app } = await setupApp();
    const attempt = await start(app, BAD, ID);
    await run(app, attempt.id, 'submit', BAD, 100_000);
    const shown = SoloAttemptViewSchema.parse(await (await send(app, 'POST', `/api/solo/attempts/${attempt.id}/reference`, { elapsedMs: 200_000 })).json());
    expect(shown).toMatchObject({ hasReference: true, referenceAtMs: 200_000 });
    expect(shown.reference).toContain('def twoPayments');
    const solved = await run(app, attempt.id, 'submit', GOOD, 300_000);
    expect(solved.attempt.result).toBe('solved-with-help');
  });
});

import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, displayArgs, displayValue, resultMatches, HintResponseSchema, RunResponseSchema, RuntimesViewSchema, type SessionView, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import type { CodeRunner } from '../coding/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { readSessionText } from '../practice/sessionFile.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const SCRIPT: FakeScript = {
  complete: { 'coach/coding-hint': { hint: 'Tailored: look at line 2 of your code.' } },
  conversation: {
    'interviewer/coding': ['Hi. Add two numbers.', { cases: [{ when: 'Submit', reply: '[[FOLLOW_UP]] Saw {{line:Submit}}' }, { when: '', reply: '[[FOLLOW_UP]] Go on.' }] }],
  },
};

const coding = {
  function: 'add',
  languages: {
    python: { signature: 'def add(a: int, b: int) -> int', starter: 'def add(a, b):\n    pass\n' },
    typescript: { signature: 'function add(a: number, b: number): number', starter: 'export function add(a: number, b: number): number {\n  return 0;\n}\n' },
  },
  examples: [{ args: [1, 2], expected: 3 }],
  hidden: [{ args: [0, 0], expected: 0 }, { args: [-1, 5], expected: 4 }],
  hints: ['Use the plus operator.', 'Return a + b.', 'return a + b'],
};

/** Runs `add` without a container: the code's `a - b` or `a + b` decides the result (the real runner has its own tests). */
const fakeRunner: CodeRunner = {
  run: async (input) => {
    const all = [...input.examples, ...input.hidden];
    const value = (args: unknown[]) => (input.code.includes('a - b') ? (args[0] as number) - (args[1] as number) : (args[0] as number) + (args[1] as number));
    const results = all.map((t, i) => ({ name: t.name ?? `Example ${i + 1}`, input: displayArgs(t.args), expected: displayValue(t.expected), actual: displayValue(value(t.args)), passed: resultMatches(value(t.args), t.expected, input.compare), stdout: '', error: null, ms: 1 }));
    const visible = results.slice(0, input.examples.length);
    const hidden = results.slice(input.examples.length);
    return { language: input.language, status: 'completed', message: null, tests: visible, passed: visible.filter((t) => t.passed).length, total: visible.length, hidden: input.hidden.length ? { passed: hidden.filter((t) => t.passed).length, total: hidden.length } : null, output: '', durationMs: 5 };
  },
};

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] }, { id: 'coding', name: 'Coding', subcategories: [{ id: 'math', name: 'Math' }] }] }),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/k1.md': questionMd({ id: 'k1', title: 'Add two numbers', category: 'coding', subcategory: 'math', difficulty: 'easy', coding }, 'Return the sum of a and b.'),
    'questions/k2.md': questionMd({ id: 'k2', title: 'No tests yet', category: 'coding', subcategory: 'math' }, 'Talk it through.'),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  let now = Date.UTC(2026, 11, 22, 9, 0);
  const app = createApp({ env: { PATH: process.env.PATH }, homeDir: dir, content, ai, practice: { now: () => now, random: () => 0 }, coding: { runner: fakeRunner } });
  return { app, ai, libraryDir, advance: (ms: number) => void (now += ms) };
}

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const send = (app: App, method: string, path: string, body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? '{}' : JSON.stringify(body) });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const codingSetup = { type: 'coding', level: 'senior', persona: 'bar-raiser', pushback: 'medium', source: { kind: 'category' }, length: { kind: 'minutes', minutes: 45 }, feedback: 'end' };

async function create(app: App, body: unknown = codingSetup): Promise<SessionView> {
  const res = await send(app, 'POST', '/api/sessions', body);
  expect(res.status).toBe(201);
  return SessionViewSchema.parse(await res.json());
}
const turn = async (app: App, id: string, answer?: string) => (await send(app, 'POST', `/api/sessions/${id}/turns`, answer === undefined ? {} : { answer })).text();
const run = async (app: App, id: string, body: unknown) => {
  const res = await send(app, 'POST', `/api/sessions/${id}/run`, body);
  expect(res.status).toBe(200);
  return RunResponseSchema.parse(await res.json());
};

describe('coding sessions through the API', () => {
  it('creates a one-problem session with the problem, starter code and phases, never the problem without tests', async () => {
    const { app } = await setupApp();
    const view = await create(app);
    expect(view).toMatchObject({ questionCount: 1, coding: { language: 'python', phase: 'clarify', code: {}, hints: [], lastRun: null, final: null, silenceMs: 60_000 } });
    expect(view.coding?.problem).toMatchObject({ title: 'Add two numbers', function: 'add', hintCount: 3, examples: [{ input: '1, 2', expected: '3' }] });
    expect(JSON.stringify(view)).not.toContain('-1, 5');
    expect(view.coding?.phases.map((p) => p.id)).toEqual(['clarify', 'approach', 'code', 'test', 'complexity', 'wrap-up']);
    const refused = await send(app, 'POST', '/api/sessions', { ...codingSetup, source: { kind: 'question', question: 'k2' } });
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).message).toContain('has no tests yet');
  });

  it('autosaves the code to the session folder and runs the examples, then Submit adds hidden counts only', async () => {
    const { app, libraryDir } = await setupApp();
    const { id } = await create(app);
    await turn(app, id);
    const saved = await send(app, 'PUT', `/api/sessions/${id}/code`, { language: 'typescript', code: 'export function add(a: number, b: number) { return a - b; }\n' });
    expect(saved.status).toBe(200);
    expect(await readFile(join(libraryDir, 'sessions', id, 'solution.ts'), 'utf8')).toContain('a - b');
    const first = await run(app, id, { mode: 'run', language: 'typescript', code: 'export function add(a: number, b: number) { return a - b; }\n' });
    expect(first.result).toMatchObject({ mode: 'run', status: 'completed', passed: 0, total: 1, hidden: null });
    expect(first.result.tests[0]).toMatchObject({ passed: false, actual: '-1', expected: '3' });
    const fixed = 'def add(a, b):\n    return a + b\n';
    const submit = await run(app, id, { mode: 'submit', language: 'python', code: fixed });
    expect(submit.result).toMatchObject({ mode: 'submit', language: 'python', passed: 1, total: 1, hidden: { passed: 2, total: 2 } });
    expect(submit.result.tests).toHaveLength(1);
    expect(submit.session.coding).toMatchObject({ language: 'python', code: { python: fixed }, final: { hidden: { passed: 2, total: 2 } } });
    const reply = await turn(app, id, 'Done, I think.');
    expect(reply.match(/"text":"([^"]*)"/g)?.join('')).toContain('hidden ');
    expect(reply).toContain('"text":"Saw in Python: 1 of 1 visible tests passed · hidden tests: 2 of 2 passed"');
    const file = readSessionText(await readFile(SessionViewSchema.parse(await (await app.request(`/api/sessions/${id}`)).json()).file, 'utf8'), 'x');
    expect(file.ok && file.record.frontMatter.coding).toMatchObject({ language: 'python', runs: 2, final: { hidden_passed: 2, hidden_total: 2 } });
  });

  it('reveals hints one at a time, tailoring rung 3, and refuses past the last', async () => {
    const { app, ai } = await setupApp();
    const { id } = await create(app);
    await turn(app, id);
    const first = HintResponseSchema.parse(await (await send(app, 'POST', `/api/sessions/${id}/hints`)).json());
    expect(first).toMatchObject({ hint: { rung: 1, text: 'Use the plus operator.', source: 'prepared' }, note: null });
    await send(app, 'POST', `/api/sessions/${id}/hints`);
    const third = HintResponseSchema.parse(await (await send(app, 'POST', `/api/sessions/${id}/hints`)).json());
    expect(third.hint).toMatchObject({ rung: 3, source: 'tailored', text: 'Tailored: look at line 2 of your code.' });
    expect(ai.fake!.calls.some((c) => c.promptId === 'coach/coding-hint' && c.prompt?.includes('return a + b'))).toBe(true);
    expect(third.session.coding?.hints).toHaveLength(3);
    const refused = await send(app, 'POST', `/api/sessions/${id}/hints`);
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('no_more_hints');
  });

  it('nudges a silent candidate once per silence as the interviewer and tells the interviewer next turn', async () => {
    const { app, advance } = await setupApp();
    const { id } = await create(app);
    const early = await send(app, 'POST', `/api/sessions/${id}/nudge`);
    expect((await errorOf(early)).code).toBe('nudge_refused');
    await turn(app, id);
    advance(61_000);
    const res = await send(app, 'POST', `/api/sessions/${id}/nudge`);
    expect(res.status).toBe(200);
    const view = SessionViewSchema.parse(await res.json());
    expect(view.transcript.at(-1)).toMatchObject({ speaker: 'interviewer', text: 'What are you thinking right now?' });
    expect(view.coding?.nudges).toEqual([61_000]);
    expect((await errorOf(await send(app, 'POST', `/api/sessions/${id}/nudge`))).code).toBe('nudge_refused');
  });

  it('runs the final code with all tests when the session ends without a Submit', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    await turn(app, id);
    await send(app, 'PUT', `/api/sessions/${id}/code`, { language: 'python', code: 'def add(a, b):\n    return a + b\n' });
    const ended = SessionViewSchema.parse(await (await send(app, 'POST', `/api/sessions/${id}/end`)).json());
    expect(ended.coding?.final).toMatchObject({ mode: 'submit', auto: true, passed: 1, hidden: { passed: 2, total: 2 } });
    const later = await send(app, 'POST', `/api/sessions/${id}/run`, { mode: 'run', language: 'python', code: 'x' });
    expect((await errorOf(later)).code).toBe('session_ended');
  });

  it('refuses coding calls on other sessions and reports the runtimes', async () => {
    const { app } = await setupApp();
    const { id } = await create(app, { ...codingSetup, type: 'behavioral', level: 'senior', length: { kind: 'questions', count: 1 } });
    const res = await send(app, 'POST', `/api/sessions/${id}/hints`);
    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('not_coding');
    // Without a coding service the app uses no container tool, and says so (033).
    const runtimes = RuntimesViewSchema.parse(await (await app.request('/api/coding/runtimes')).json());
    expect(runtimes).toMatchObject({ runtime: { tool: null, ready: false }, languages: { python: { available: false } } });
  });
});

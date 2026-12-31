import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, QuestionListSchema, type SessionView, SessionViewSchema, type TurnEvent, TurnEventSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const SCRIPT: FakeScript = { conversation: { 'interviewer/system': ['Hello. Tell me about a disagreement.', '[[FOLLOW_UP]] Why?', '[[END]] Thanks, bye.'] } };

async function setupApp(options: { library?: boolean; script?: FakeScript } = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/g1.md': questionMd({ id: 'g1', title: 'Graph', category: 'coding', subcategory: 'graphs' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
    'personas/coach.md': markdown({ name: 'Coach', kind: 'coach' }, 'Coaches.'),
    'personas/northwind-safety-hm.md': markdown({ name: 'Safety HM', kind: 'interviewer', source: 'research', role: 'northwind', sources: ['https://x.example'] }, 'Calm.'),
  });
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: options.script ?? SCRIPT });
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 21, 9, 30), random: () => 0 } });
  return { app, ai, libraryDir };
}

const setup = {
  type: 'behavioral',
  level: 'senior_em',
  persona: 'bar-raiser',
  pushback: 'high',
  source: { kind: 'category', subcategory: 'conflict' },
  length: { kind: 'questions', count: 1 },
  feedback: 'end',
};

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const post = (app: App, path: string, body?: unknown) =>
  app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body === undefined ? '{}' : JSON.stringify(body) });

async function create(app: App, body: unknown = setup): Promise<SessionView> {
  const res = await post(app, '/api/sessions', body);
  expect(res.status).toBe(201);
  return SessionViewSchema.parse(await res.json());
}

async function turn(app: App, id: string, answer?: string): Promise<TurnEvent[]> {
  const res = await post(app, `/api/sessions/${id}/turns`, answer === undefined ? {} : { answer });
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toContain('application/x-ndjson');
  return (await res.text()).trim().split('\n').map((line) => TurnEventSchema.parse(JSON.parse(line)));
}

const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

describe('POST /api/sessions', () => {
  it('refuses a loop link: loop rounds start from their loop (023)', async () => {
    const { app } = await setupApp();
    const res = await post(app, '/api/sessions', { ...setup, loop: { id: 'x-loop', round: 1, of: 2 } });
    expect(res.status).toBe(422);
    expect(await errorOf(res)).toMatchObject({ message: 'Loop rounds start from their loop.', fields: [{ field: 'loop' }] });
  });

  it('creates the session folder and file and returns the view', async () => {
    const { app } = await setupApp();
    const view = await create(app);

    expect(view).toMatchObject({ id: '2026-12-21-behavioral-bar-raiser', phase: 'interviewer', questionCount: 1, labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Bar raiser' }, ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' } });
    expect(await readFile(view.file, 'utf8')).toContain('status: active');
  });

  it('refuses each unusable choice, naming the field', async () => {
    const { app } = await setupApp();
    const cases: [Record<string, unknown>, string, RegExp][] = [
      [{ type: 'coding' }, 'source', /No questions match/],
      [{ type: 'nope' }, 'type', /no interview type/],
      [{ level: 'cto' }, 'level', /no level/],
      [{ persona: 'coach' }, 'persona', /no interviewer persona/],
      [{ persona: 'northwind-safety-hm' }, 'persona', /only for practice for its role/],
      [{ type: 'coding', feedback: 'after-each' }, 'feedback', /behavioral, people management and open-ended/],
      [{ source: { kind: 'category', subcategory: 'failure' } }, 'source', /No questions match/],
    ];
    for (const [change, field, message] of cases) {
      const res = await post(app, '/api/sessions', { ...setup, ...change });
      expect(res.status, field).toBe(422);
      expect(await errorOf(res), field).toMatchObject({ code: 'validation_failed', message: expect.stringMatching(message), fields: [{ field }] });
    }
  });

  it('refuses a body that does not parse', async () => {
    const { app } = await setupApp();
    expect((await post(app, '/api/sessions', { ...setup, length: { kind: 'minutes', minutes: 7 } })).status).toBe(400);
  });

  it('needs a library folder', async () => {
    const { app } = await setupApp({ library: false });
    const res = await post(app, '/api/sessions', setup);
    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('no_library');
  });
});

describe('POST /api/sessions/:id/turns', () => {
  it('streams the interviewer turns as NDJSON through a follow-up to the closing', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);

    const opening = await turn(app, id);
    expect(opening.filter((e) => e.type === 'text').map((e) => (e.type === 'text' ? e.text : '')).join('')).toBe('Hello. Tell me about a disagreement.');
    expect(opening.at(-1)).toMatchObject({ type: 'done', session: { phase: 'answer', questionNumber: 1 } });
    expect((await turn(app, id, 'I disagreed.')).at(-1)).toMatchObject({ type: 'done', session: { followUpsAsked: 1 } });
    expect((await turn(app, id, 'Because.')).at(-1)).toMatchObject({ type: 'done', session: { status: 'completed', phase: 'done' } });
  });

  it('streams a failure event with the plain message', async () => {
    const { app } = await setupApp({ script: { conversation: { 'interviewer/system': [{ fail: 'usage_limit' }] } } });
    const { id } = await create(app);
    expect((await turn(app, id)).at(-1)).toMatchObject({ type: 'failure', failure: { kind: 'usage_limit', message: expect.stringContaining('usage limit') } });
  });

  it('refuses an answer in the wrong phase, an empty answer and one that is too long', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: 'early' })).status).toBe(400);
    await turn(app, id);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: '  ' })).status).toBe(400);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: 'x'.repeat(20_001) })).status).toBe(400);
  });

  it('passes the time to start on, and refuses an out-of-range one (026)', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    await turn(app, id);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: 'Hi.', startMs: -1 })).status).toBe(400);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: 'Hi.', startMs: 3_600_001 })).status).toBe(400);

    const res = await post(app, `/api/sessions/${id}/turns`, { answer: 'I disagreed.', startMs: 0 });
    const last = (await res.text()).trim().split('\n').map((line) => TurnEventSchema.parse(JSON.parse(line))).at(-1);
    expect(last?.type === 'done' ? last.session.timeToStart : undefined).toEqual([{ answer: 1, seconds: 0 }]);
  });

  it('refuses a second turn while one is running', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    const first = post(app, `/api/sessions/${id}/turns`);
    const second = await post(app, `/api/sessions/${id}/turns`);
    expect([second.status, (await errorOf(second)).code]).toEqual([409, 'session_busy']);
    await (await first).text();
  });

  it('answers 404 for an unknown session', async () => {
    const { app } = await setupApp();
    expect((await post(app, '/api/sessions/nope/turns')).status).toBe(404);
  });
});

describe('pause, resume, end and scratchpad', () => {
  it('pauses, resumes, ends and keeps the scratchpad out of every AI message', async () => {
    const { app, ai } = await setupApp();
    const { id, file } = await create(app);
    await turn(app, id);
    expect(SessionViewSchema.parse(await (await post(app, `/api/sessions/${id}/pause`)).json()).paused).toBe(true);
    expect((await post(app, `/api/sessions/${id}/turns`, { answer: 'A' })).status).toBe(409);
    expect(SessionViewSchema.parse(await (await post(app, `/api/sessions/${id}/resume`)).json()).paused).toBe(false);

    const saved = await app.request(`/api/sessions/${id}/scratchpad`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'PRIVATE NOTE' }) });
    expect(saved.status).toBe(200);
    await turn(app, id, 'My answer');
    const ended = SessionViewSchema.parse(await (await post(app, `/api/sessions/${id}/end`)).json());

    expect(ended).toMatchObject({ status: 'ended-early', scratchpad: 'PRIVATE NOTE' });
    expect(await readFile(join(file, '..', 'scratchpad.md'), 'utf8')).toBe('PRIVATE NOTE');
    expect(ai.fake!.calls.filter((c) => c.kind === 'send').some((c) => c.prompt?.includes('PRIVATE'))).toBe(false);
  });
});

describe('GET /api/sessions/:id', () => {
  it('returns the live view, and after a restart reads the file as interrupted', async () => {
    const first = await setupApp();
    const { id } = await create(first.app);
    await turn(first.app, id);
    expect(SessionViewSchema.parse(await (await first.app.request(`/api/sessions/${id}`)).json())).toMatchObject({ status: 'active', questionNumber: 1 });

    const content = await createContentLibrary({ builtInDir: join(first.libraryDir!, '..', 'content'), libraryDir: first.libraryDir });
    const restarted = createApp({ env: {}, homeDir: '/', content, ai: first.ai });
    const view = SessionViewSchema.parse(await (await restarted.request(`/api/sessions/${id}`)).json());
    expect(view).toMatchObject({ status: 'interrupted', phase: 'done', questions: [{ id: 'c1', title: 'Disagreement' }], labels: { persona: 'Bar raiser' } });
    expect(view.transcript).toHaveLength(1);
    expect((await post(restarted, `/api/sessions/${id}/turns`, { answer: 'A' })).status).toBe(409);
  });

  it('answers 404 for an unknown id', async () => {
    const { app } = await setupApp();
    expect((await app.request('/api/sessions/2026-01-01-x')).status).toBe(404);
  });
});

describe('Never practiced (D-041)', () => {
  it('drops a question once a session has asked it', async () => {
    const { app } = await setupApp();
    const before = QuestionListSchema.parse(await (await app.request('/api/questions?collection=smart:never-practiced')).json());
    expect(before.questions.map((q) => q.id)).toContain('c1');
    const { id } = await create(app);
    await turn(app, id);
    const after = QuestionListSchema.parse(await (await app.request('/api/questions?collection=smart:never-practiced')).json());
    expect(after.questions.map((q) => q.id)).not.toContain('c1');
  });
});

import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, AttemptListSchema, HistoryListSchema, SessionDeletedSchema, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type AiRuntime, createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { stringify } from 'yaml';
import { feedbackMd, sessionMd, writeHistoryContent, writeSessions } from '../history/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
const OLD = '2026-11-30-behavioral-bar-raiser';
const NEW = '2026-12-09-behavioral-hiring-manager';
const CODING = '2026-12-01-coding-bar-raiser';

const FILES = {
  [`${OLD}/session.md`]: sessionMd({ id: OLD, started: '2026-11-30T12:00:00.000Z', ended: '2026-11-30T12:20:00.000Z', persona: 'bar-raiser' }),
  [`${OLD}/feedback.md`]: feedbackMd(OLD, 'lean-no', [2, 3]),
  [`${NEW}/session.md`]: sessionMd({ id: NEW }),
  [`${NEW}/feedback.md`]: feedbackMd(NEW, 'lean-hire', [4, 3]),
  [`${CODING}/session.md`]: sessionMd({
    id: CODING,
    started: '2026-12-01T12:00:00.000Z',
    ended: '2026-12-01T12:30:00.000Z',
    type: 'coding',
    persona: 'bar-raiser',
    questions: ['q-graph'],
    titles: ['Shortest path'],
    entries: [
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Find the shortest path.' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'I would use Dijkstra with a heap.' },
    ],
  }),
};

const RUBRIC = stringify({ name: 'Behavioral', categories: ['behavioral'], dimensions: [{ id: 'structure', name: 'Structure', description: 'STAR.' }] });

async function setupApp(options: { library?: boolean; files?: Record<string, string>; gateGrades?: Promise<void> } = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeHistoryContent(builtInDir);
  await mkdir(join(builtInDir, 'rubrics'), { recursive: true });
  await writeFile(join(builtInDir, 'rubrics', 'behavioral.yaml'), RUBRIC);
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir, { recursive: true });
  if (libraryDir) await writeSessions(libraryDir, options.files ?? FILES);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const fake = await createAiRuntime({
    env: { AI_PROVIDER: 'fake' },
    personalFile: join(dir, 'ai.yaml'),
    fakeScript: { conversation: { 'interviewer/system': ['Hello. Tell me about an incident.', '[[END]] Thanks.'] }, complete: { 'grader/system': { fail: 'timeout' } } },
  });
  const gate = options.gateGrades;
  const ai: AiRuntime = gate ? { ...fake, forJob: (job) => ({ ...fake.forJob(job), complete: async (r) => (await gate, fake.forJob(job).complete(r)) }) } : fake;
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 21, 9, 30), random: () => 0 } });
  return { app, libraryDir: libraryDir! };
}

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const history = async (app: App, query = '') => HistoryListSchema.parse(await (await app.request(`/api/history${query}`)).json());
const ids = (list: { sessions: { id: string }[] }) => list.sessions.map((s) => s.id);
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const post = (app: App, path: string, body: unknown = {}) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('GET /api/history', () => {
  it('lists every session newest first with the total, options and no issues', async () => {
    const { app } = await setupApp();

    const list = await history(app);

    expect(ids(list)).toEqual([NEW, CODING, OLD]);
    expect(list.total).toBe(3);
    expect(list.library).toBe(true);
    expect(list.issues).toEqual([]);
    expect(list.sessions[0]).toMatchObject({ persona: { name: 'Hiring manager' }, report: { state: 'ready', signal: 'lean-hire' }, questionCount: 2, match: null });
    expect(list.options.types.map((t) => t.id)).toEqual(['behavioral', 'coding']);
  });

  it('is empty and says so without a library folder', async () => {
    const { app } = await setupApp({ library: false });
    expect(await history(app)).toEqual({ sessions: [], total: 0, options: { types: [], subcategories: [], personas: [], roles: [] }, issues: [], library: false });
  });

  it('applies the filters from the query string and keeps the options and total of the whole record', async () => {
    const { app } = await setupApp();

    expect(ids(await history(app, '?type=behavioral'))).toEqual([NEW, OLD]);
    expect(ids(await history(app, '?persona=bar-raiser&grading=not-graded'))).toEqual([CODING]);
    expect(ids(await history(app, '?subcategory=graphs'))).toEqual([CODING]);
    expect(ids(await history(app, '?grading=lean-no'))).toEqual([OLD]);
    const ranged = await history(app, '?from=2026-12-01&to=2026-12-09&grading=bogus');
    expect(ids(ranged)).toEqual([NEW, CODING]);
    expect(ranged.total).toBe(3);
    expect(ranged.options.personas).toHaveLength(2);
  });

  it('searches transcripts and returns a snippet only with a search', async () => {
    const { app } = await setupApp();

    const list = await history(app, '?q=DIJKSTRA%20heap');

    expect(ids(list)).toEqual([CODING]);
    const match = list.sessions[0]!.match!;
    expect(match.marks.map((m) => match.text.slice(m.start, m.end))).toEqual(['Dijkstra', 'heap']);
    expect(ids(await history(app, '?q=%20%3F%3F'))).toEqual([NEW, CODING, OLD]);
  });

  it('lists an invalid session file as an issue naming the file and the field', async () => {
    const { app, libraryDir } = await setupApp({ files: { [`${NEW}/session.md`]: sessionMd({ id: NEW, status: 'paused' as never }) } });
    const list = await history(app);
    expect(list.sessions).toEqual([]);
    expect(list.issues).toEqual([{ file: join(libraryDir, 'sessions', NEW, 'session.md'), field: 'status', message: expect.any(String) }]);
  });
});

describe('the record follows the files', () => {
  it('shows a hand-edited report, a copied-in folder and a removed one on the next request', async () => {
    const { app, libraryDir } = await setupApp();
    await history(app);

    await writeFile(join(libraryDir, 'sessions', NEW, 'feedback.md'), feedbackMd(NEW, 'strong-hire'));
    await writeSessions(libraryDir, { '2026-12-12-behavioral-hiring-manager/session.md': sessionMd({ id: '2026-12-12-behavioral-hiring-manager', started: '2026-12-12T12:00:00.000Z' }) });
    const list = await history(app);

    expect(ids(list)).toEqual(['2026-12-12-behavioral-hiring-manager', NEW, CODING, OLD]);
    expect(list.sessions[1]!.report.signal).toBe('strong-hire');
  });

  it('lists a session the moment practice creates it, as running', async () => {
    const { app } = await setupApp({ files: {} });
    const created = SessionViewSchema.parse(await (await post(app, '/api/sessions', { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end' })).json());

    const list = await history(app);

    expect(list.sessions.map((s) => [s.id, s.status])).toEqual([[created.id, 'active']]);
  });
});

describe('GET /api/questions/:id/attempts', () => {
  it('lists the attempts at a question, newest first, with the review of graded ones', async () => {
    const { app } = await setupApp();

    const { attempts } = AttemptListSchema.parse(await (await app.request('/api/questions/q-incident/attempts')).json());

    expect(attempts.map((a) => [a.sessionId, a.review?.score])).toEqual([
      [NEW, 4],
      [OLD, 2],
    ]);
  });

  it('has no attempts for an unknown question', async () => {
    const { app } = await setupApp();
    expect(AttemptListSchema.parse(await (await app.request('/api/questions/nope/attempts')).json())).toEqual({ attempts: [] });
  });
});

describe('DELETE /api/sessions/:id', () => {
  it('removes the whole session folder', async () => {
    const { app, libraryDir } = await setupApp();

    const res = await app.request(`/api/sessions/${OLD}`, { method: 'DELETE' });

    expect(res.status).toBe(200);
    expect(SessionDeletedSchema.parse(await res.json())).toEqual({ deleted: OLD });
    expect(await readdir(join(libraryDir, 'sessions'))).not.toContain(OLD);
    expect(ids(await history(app))).toEqual([NEW, CODING]);
  });

  it('answers 404 for a bad id, a folder without a session or no library', async () => {
    const { app, libraryDir } = await setupApp();
    await mkdir(join(libraryDir, 'sessions', '2026-01-01-empty'));
    for (const id of ['..', 'Not-An-Id', '2026-01-01-empty', '2026-01-02-missing']) {
      const res = await app.request(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      expect(res.status, id).toBe(404);
    }
    const none = await setupApp({ library: false });
    expect((await none.app.request(`/api/sessions/${OLD}`, { method: 'DELETE' })).status).toBe(404);
  });

  it('refuses a running session', async () => {
    const { app } = await setupApp({ files: {} });
    const created = SessionViewSchema.parse(await (await post(app, '/api/sessions', { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end' })).json());

    const res = await app.request(`/api/sessions/${created.id}`, { method: 'DELETE' });

    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('session_active');
  });

  it('refuses a session while it is being graded', async () => {
    let release!: () => void;
    const { app } = await setupApp({ gateGrades: new Promise<void>((resolve) => (release = resolve)) });
    const response = await post(app, `/api/sessions/${NEW}/feedback`, { replace: true });
    expect(response.status).toBe(200);

    const res = await app.request(`/api/sessions/${NEW}`, { method: 'DELETE' });

    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('session_busy');
    release();
    await response.text();
  });
});

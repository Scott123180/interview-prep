import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, FeedbackViewSchema, type GradeEvent, GradeEventSchema, SessionViewSchema } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const ANSWER = 'I set up weekly one-on-ones and we agreed on a 30-day plan. Things got a lot better.';
const GRADE = {
  signal: 'lean-hire',
  summary: 'Clear plan. No result.',
  dimensions: [{ id: 'structure', score: 3, comment: 'Fine.', evidence: ['I set up weekly one-on-ones'] }],
  questions: [
    {
      number: 1,
      score: 2,
      comment: 'Say what changed.',
      strengths: ['A plan'],
      gaps: ['No number'],
      highlights: [{ quote: 'Things got a lot better.', kind: 'vague', note: 'How much?' }],
      outline: [
        { label: 'Action', text: 'Weekly one-on-ones, 30-day plan' },
        { label: 'Result', text: '[add: what changed]' },
      ],
    },
  ],
  nextSteps: ['Close with a number.', 'Rehearse the story.'],
};
const SCRIPT: FakeScript = {
  conversation: { 'interviewer/system': ['Hello. Tell me about a disagreement.', '[[END]] Thanks, bye.'] },
  complete: { 'grader/system': GRADE },
};
const RUBRIC = stringify({ name: 'Behavioral', categories: ['behavioral'], dimensions: [{ id: 'structure', name: 'Structure', description: 'STAR.' }] });

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
    'rubrics/behavioral.yaml': RUBRIC,
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  return createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 21, 9, 30), random: () => 0 } });
}

type App = Awaited<ReturnType<typeof setupApp>>;
const post = (app: App, path: string, body: unknown = {}) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const lines = async (res: Response) => (await res.text()).trim().split('\n').map((l) => GradeEventSchema.parse(JSON.parse(l)));
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

const SETUP = { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end' };

/** A one-question session; `answer` false ends it before answering. */
async function session(app: App, answer = true): Promise<string> {
  const { id } = SessionViewSchema.parse(await (await post(app, '/api/sessions', SETUP)).json());
  await (await post(app, `/api/sessions/${id}/turns`)).text();
  if (answer) await (await post(app, `/api/sessions/${id}/turns`, { answer: ANSWER })).text();
  await post(app, `/api/sessions/${id}/end`);
  return id;
}

describe('feedback routes', () => {
  it('404s for an unknown session', async () => {
    const app = await setupApp();

    expect((await app.request('/api/sessions/nope/feedback')).status).toBe(404);
    expect((await post(app, '/api/sessions/nope/feedback')).status).toBe(404);
  });

  it('refuses to grade a running interview', async () => {
    const app = await setupApp();
    const { id } = SessionViewSchema.parse(await (await post(app, '/api/sessions', SETUP)).json());

    const res = await post(app, `/api/sessions/${id}/feedback`);

    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('session_active');
  });

  it('refuses to grade a session with no answers', async () => {
    const app = await setupApp();
    const id = await session(app, false);

    const res = await post(app, `/api/sessions/${id}/feedback`);

    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('nothing_to_grade');
  });

  it('streams the grading steps as NDJSON and saves a report the GET reads back', async () => {
    const app = await setupApp();
    const id = await session(app);

    const res = await post(app, `/api/sessions/${id}/feedback`);
    expect(res.headers.get('content-type')).toContain('application/x-ndjson');
    const events: GradeEvent[] = await lines(res);

    expect(events.map((e) => (e.type === 'step' ? e.step : e.type))).toEqual(['preparing', 'grading', 'checking', 'saving', 'done']);
    const view = FeedbackViewSchema.parse(await (await app.request(`/api/sessions/${id}/feedback`)).json());
    expect(view.state).toBe('ready');
    expect(view.report?.questions[0]?.highlights[0]?.quote).toBe('Things got a lot better.');
    expect((await errorOf(await post(app, `/api/sessions/${id}/feedback`))).code).toBe('report_exists');
  });

  it('rejects a malformed body', async () => {
    const app = await setupApp();
    const id = await session(app);

    expect((await post(app, `/api/sessions/${id}/feedback`, { replace: 'yes' })).status).toBe(400);
  });
});

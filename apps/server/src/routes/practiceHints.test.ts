import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, CoachHintResponseSchema, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { storyInput } from '../stories/testing.ts';
import { useTempDir } from '../test-helpers.ts';

// Coach hints during a live conversation interview (029).
const tempDir = useTempDir();
const HINT = { hint: 'Your on-call story fits: say how many pages were missed before and after.', story: 'on-call-turnaround' };
const SCRIPT: FakeScript = {
  conversation: { 'interviewer/system': ['Tell me about managing an underperformer.', '[[FOLLOW_UP]] What changed?', '[[END]] Thanks.'] },
  complete: { 'coach/live-hint': HINT },
};

async function setupApp(script: FakeScript = SCRIPT) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const categories = ['behavioral', 'system-design'].map((id) => ({ id, name: id, subcategories: [{ id: `${id}-x`, name: 'X' }] }));
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories }),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Underperformer', subcategory: 'behavioral-x' }),
    'questions/d1.md': questionMd({ id: 'd1', title: 'URL shortener', category: 'system-design', subcategory: 'system-design-x' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes every claim.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: script });
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 30, 9), random: () => 0 } });
  const post = (path: string, body: unknown) => app.request(`http://localhost/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const get = (path: string) => app.request(`http://localhost/api${path}`);
  return { post, get, ai };
}

const setup = { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end' };

/** A started session waiting for the answer to question 1, with one story in the bank. */
async function waiting(app: Awaited<ReturnType<typeof setupApp>>, change: Record<string, unknown> = {}) {
  expect((await app.post('/stories', { input: storyInput({ title: 'On-call turnaround', competencies: [] }) })).status).toBe(201);
  const view = SessionViewSchema.parse(await (await app.post('/sessions', { ...setup, ...change })).json());
  await (await app.post(`/sessions/${view.id}/turns`, {})).text();
  return view.id;
}

const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

describe('POST /api/sessions/:id/coach-hints', () => {
  it('gives a hint with the suggested story, saved with the session and kept out of the interview', async () => {
    const app = await setupApp();
    const id = await waiting(app);

    const res = await app.post(`/sessions/${id}/coach-hints`, { draft: 'I set up one-on-ones' });

    expect(res.status).toBe(200);
    const { hint, session } = CoachHintResponseSchema.parse(await res.json());
    expect(hint).toMatchObject({ question: 1, text: HINT.hint, story: { slug: 'on-call-turnaround', title: 'On-call turnaround' }, auto: false });
    expect(session.coachHints).toHaveLength(1);
    expect(session.transcript.map((e) => e.text)).not.toContain(HINT.hint);
    expect(app.ai.fake!.calls.find((c) => c.promptId === 'coach/live-hint')!.prompt).toContain('I set up one-on-ones');
    await (await app.post(`/sessions/${id}/turns`, { answer: 'We fixed it.' })).text();
    expect(app.ai.fake!.calls.filter((c) => c.kind === 'send').map((c) => c.prompt).join('\n')).not.toContain(HINT.hint);
  });

  it('refuses a hint in a system design round', async () => {
    const app = await setupApp({ ...SCRIPT, conversation: { 'interviewer/system-design': ['Design a URL shortener.'] } });
    const id = await waiting(app, { type: 'system-design', length: { kind: 'minutes', minutes: 45 } });

    const res = await app.post(`/sessions/${id}/coach-hints`, {});

    expect(res.status).toBe(409);
    expect(await errorOf(res)).toMatchObject({ code: 'hint_refused' });
  });

  it('refuses a second request while one is on its way, and a fourth hint for the question', async () => {
    const app = await setupApp();
    const id = await waiting(app);

    const [first, second] = await Promise.all([app.post(`/sessions/${id}/coach-hints`, {}), app.post(`/sessions/${id}/coach-hints`, {})]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await errorOf(first.status === 409 ? first : second)).toMatchObject({ code: 'busy' });
    await app.post(`/sessions/${id}/coach-hints`, {});
    await app.post(`/sessions/${id}/coach-hints`, {});

    const fourth = await app.post(`/sessions/${id}/coach-hints`, {});
    expect(fourth.status).toBe(409);
    expect(await errorOf(fourth)).toMatchObject({ code: 'no_more_hints' });
  });

  it('records nothing when the coach fails', async () => {
    const app = await setupApp({ ...SCRIPT, complete: { 'coach/live-hint': { fail: 'usage_limit' } } });
    const id = await waiting(app);

    const res = await app.post(`/sessions/${id}/coach-hints`, {});

    expect(res.status).toBe(502);
    expect(await errorOf(res)).toMatchObject({ code: 'ai_failed', message: expect.stringMatching(/^The coach could not give a hint/) });
    const view = SessionViewSchema.parse(await (await app.get(`/sessions/${id}`)).json());
    expect(view.coachHints).toEqual([]);
  });
});

describe('automatic hints with live coach hints (029)', () => {
  it('refuses an automatic hint without the live coach hints timing, naming the field', async () => {
    const app = await setupApp();
    const id = await waiting(app);

    const res = await app.post(`/sessions/${id}/coach-hints`, { auto: true });

    expect(res.status).toBe(422);
    expect((await errorOf(res)).fields?.[0]?.field).toBe('feedback');
  });

  it('gives one automatic hint per question, counted toward the three', async () => {
    const app = await setupApp();
    const id = await waiting(app, { feedback: 'hints' });

    const first = CoachHintResponseSchema.parse(await (await app.post(`/sessions/${id}/coach-hints`, { auto: true })).json());
    const again = CoachHintResponseSchema.parse(await (await app.post(`/sessions/${id}/coach-hints`, { auto: true })).json());
    await app.post(`/sessions/${id}/coach-hints`, {});
    await app.post(`/sessions/${id}/coach-hints`, {});

    expect(first.hint).toMatchObject({ auto: true });
    expect(again.hint).toBeNull();
    expect((await app.post(`/sessions/${id}/coach-hints`, {})).status).toBe(409);
  });
});

import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, FeedbackViewSchema, RehearseResultSchema, StoryBankViewSchema, StoryDraftSchema, StoryFitListSchema, StoryViewSchema, TurnEventSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { storyInput } from '../stories/testing.ts';
import { useTempDir } from '../test-helpers.ts';

// The story bank API (019): files, the bank view, the feedback prefill, fit, and a rehearsal
// end to end through practice (006) and grading (007).

const tempDir = useTempDir();
const NOW = Date.UTC(2026, 11, 21, 9, 30);
const dimension = (id: string) => ({ id, score: 3, comment: 'Fine.', evidence: [] });
const GRADE = {
  signal: 'lean-hire', summary: 'Clear story.', nextSteps: ['Say the number.', 'Keep it short.'],
  dimensions: ['diagnosis', 'action', 'care', 'outcome', 'communication', 'structure', 'specifics', 'ownership', 'leadership', 'concision', 'delivery'].map(dimension),
  questions: [{ number: 1, score: 4, comment: 'Good.', strengths: [], gaps: [], highlights: [], outline: [{ label: 'Situation', text: 'A tense team' }, { label: 'Result', text: 'Calmer [add: number]' }] }],
};
const SCRIPT: FakeScript = {
  conversation: { 'interviewer/system': ['Hello. Tell me about a hard performance conversation.', '[[END]] Thanks, that is all.'] },
  complete: { 'grader/system': { cases: [{ when: '# Story rehearsal', answer: { ...GRADE, storyPoints: [{ number: 1, landed: true, note: 'Clear setup.' }, { number: 5, landed: false, note: 'Say the number.' }] } }, { when: '', answer: GRADE }] } },
};

async function setupApp() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => NOW, random: () => 0 }, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? (method === 'GET' || method === 'DELETE' ? undefined : '{}') : JSON.stringify(body) });
  return { send, ai, libraryDir };
}
type Send = Awaited<ReturnType<typeof setupApp>>['send'];

const lines = async (res: Response) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l) as unknown);
async function create(send: Send, overrides = {}) {
  const res = await send('POST', '/stories', { input: storyInput({ metrics: ['0 missed pages'], ...overrides }) });
  expect(res.status).toBe(201);
  return StoryViewSchema.parse(await res.json()).story;
}

describe('story files through the API', () => {
  it('creates, reads, updates, rates and deletes a story', async () => {
    const { send } = await setupApp();
    const story = await create(send);
    expect(StoryBankViewSchema.parse(await (await send('GET', '/stories')).json()).stories.map((s) => s.slug)).toEqual([story.slug]);
    const updated = StoryViewSchema.parse(await (await send('PUT', `/stories/${story.slug}`, storyInput({ title: 'Renamed' }))).json());
    expect(updated.story).toMatchObject({ slug: story.slug, title: 'Renamed' });
    expect(StoryViewSchema.parse(await (await send('PUT', `/stories/${story.slug}/strength`, { strength: 4 })).json()).story.strength).toBe(4);
    expect(await (await send('DELETE', `/stories/${story.slug}`)).json()).toEqual({ deleted: story.slug });
    expect((await send('GET', `/stories/${story.slug}`)).status).toBe(404);
  });

  it('names every invalid field of a story and refuses a bad strength', async () => {
    const { send } = await setupApp();
    const res = await send('POST', '/stories', { input: { title: '', strength: 7 } });
    expect(res.status).toBe(422);
    expect(ApiErrorSchema.parse(await res.json()).error.fields!.map((f) => f.field)).toEqual(expect.arrayContaining(['input.title', 'input.strength']));
    const story = await create(send);
    expect((await send('PUT', `/stories/${story.slug}/strength`, { strength: 0 })).status).toBe(422);
  });

  it('lists the stories that fit a question, strong first', async () => {
    const { send } = await setupApp();
    await create(send, { title: 'Strong one' });
    await create(send, { title: 'Partial one', result: '' });
    const fit = StoryFitListSchema.parse(await (await send('GET', '/stories/fit?question=people-underperformer')).json());
    expect(fit.stories.map((s) => [s.title, s.fit])).toEqual([['Strong one', 'strong'], ['Partial one', 'partial']]);
    expect((await send('GET', '/stories/fit?question=nope')).status).toBe(404);
  });
});

describe('rehearsing a story', () => {
  it('starts a one-question session for the story, records last rehearsed, and grades its key points', async () => {
    const { send, ai } = await setupApp();
    const story = await create(send);
    const started = RehearseResultSchema.parse(await (await send('POST', `/stories/${story.slug}/rehearse`, {})).json());
    expect(started).toMatchObject({ fallback: false, competency: 'performance' });
    expect(started.session.setup).toMatchObject({ type: 'people-management', story: { slug: story.slug }, length: { kind: 'questions', count: 1 } });
    expect(started.session.labels.story).toBe('On-call turnaround');
    const id = started.session.id;
    expect(await readFile(started.session.file, 'utf8')).toContain(`story: ${story.slug}`);
    await lines(await send('POST', `/sessions/${id}/turns`, {}));
    const events = (await lines(await send('POST', `/sessions/${id}/turns`, { answer: 'My team had a brilliant but difficult engineer.' }))).map((e) => TurnEventSchema.parse(e));
    expect(events.at(-1)).toMatchObject({ type: 'done', session: { status: 'completed' } });
    expect(ai.fake!.calls.find((c) => c.kind === 'conversation')!.system).toContain('rehearsing a prepared story, "On-call turnaround"');
    expect(StoryViewSchema.parse(await (await send('GET', `/stories/${story.slug}`)).json()).story.lastRehearsed).toBe('2026-12-21');
    await lines(await send('POST', `/sessions/${id}/feedback`, {}));
    const feedback = FeedbackViewSchema.parse(await (await send('GET', `/sessions/${id}/feedback`)).json());
    expect(feedback.report!.story).toEqual({
      slug: story.slug, title: 'On-call turnaround',
      points: [
        { label: 'Situation', text: 'Six-person team.', landed: true, note: 'Clear setup.' },
        { label: 'Task', text: 'Fix reliability.', landed: null, note: 'not judged' },
        { label: 'Action', text: 'Pairing and runbooks.', landed: null, note: 'not judged' },
        { label: 'Result', text: 'Zero missed pages in 60 days.', landed: null, note: 'not judged' },
        { label: 'Metric', text: '0 missed pages', landed: false, note: 'Say the number.' },
      ],
    });
    const grade = ai.fake!.calls.find((c) => c.kind === 'complete' && c.promptId === 'grader/system')!;
    expect(grade.prompt).toContain('5. Metric: 0 missed pages');
    expect(StoryViewSchema.parse(await (await send('GET', `/stories/${story.slug}`)).json()).rehearsals).toMatchObject({ count: 1, lastSession: id });
  });

  it('leaves last rehearsed alone when the rehearsal ends without an answer', async () => {
    const { send } = await setupApp();
    const story = await create(send);
    const { session } = RehearseResultSchema.parse(await (await send('POST', `/stories/${story.slug}/rehearse`, {})).json());
    await lines(await send('POST', `/sessions/${session.id}/turns`, {}));
    expect((await send('POST', `/sessions/${session.id}/end`, {})).status).toBeLessThan(300);
    expect(StoryViewSchema.parse(await (await send('GET', `/stories/${story.slug}`)).json()).story.lastRehearsed).toBeNull();
  });

  it('refuses a session for a story that is gone and a rehearsal of an unknown story', async () => {
    const { send } = await setupApp();
    expect((await send('POST', '/stories/nobody/rehearse', {})).status).toBe(404);
    const res = await send('POST', '/sessions', { type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end', story: { slug: 'gone' } });
    expect(res.status).toBe(422);
    expect(ApiErrorSchema.parse(await res.json()).error.fields).toEqual([{ field: 'story', message: expect.stringMatching(/no story/) }]);
  });
});

describe('Save as story', () => {
  it('prefills the editor from a graded question, and 404s without a report', async () => {
    const { send } = await setupApp();
    const story = await create(send);
    const { session } = RehearseResultSchema.parse(await (await send('POST', `/stories/${story.slug}/rehearse`, {})).json());
    expect((await send('GET', `/stories/draft?session=${session.id}&question=1`)).status).toBe(404);
    await lines(await send('POST', `/sessions/${session.id}/turns`, {}));
    await lines(await send('POST', `/sessions/${session.id}/turns`, { answer: 'We were a tense team.' }));
    await lines(await send('POST', `/sessions/${session.id}/feedback`, {}));
    const res = await send('GET', `/stories/draft?session=${session.id}&question=1`);
    const json: unknown = await res.json();
    expect(res.status, JSON.stringify(json)).toBe(200);
    const draft = StoryDraftSchema.parse(json);
    expect(draft).toMatchObject({ source: 'feedback', sourceRef: session.id, input: { title: 'A high performer who hurts the team', situation: 'A tense team', result: 'Calmer [add: number]', competencies: ['performance'], tracks: ['em'] } });
  });
});

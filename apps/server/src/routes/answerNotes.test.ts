import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { AnswerNoteResponseSchema, ApiErrorSchema, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { type AiRuntime, createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { grade, rubric } from '../feedback/testing.ts';
import { useTempDir } from '../test-helpers.ts';

// Notes after each answer (029).
const tempDir = useTempDir();
const NOTE = { score: 3, note: 'A clear situation; close with the result.' };
const SCRIPT: FakeScript = {
  conversation: { 'interviewer/system': ['Tell me about managing an underperformer.', '[[FOLLOW_UP]] What changed?', '[[END]] Thanks.'] },
  complete: { 'grader/answer-note': NOTE, 'grader/system': grade({ questions: [grade().questions[0]!] }), 'coach/live-hint': { hint: 'Say the number.', story: '' } },
};

/** Grader calls wait for `release` when `hold` is set. */
function holding(ai: AiRuntime) {
  const state = { hold: false, release: () => undefined as void };
  const runtime: AiRuntime = {
    ...ai,
    forJob(job) {
      const inner = ai.forJob(job);
      return { ...inner, complete: async (request) => {
        if (state.hold && job === 'grader') await new Promise<void>((resolve) => (state.release = resolve));
        return inner.complete(request);
      } };
    },
  };
  return { runtime, state };
}

async function setupApp(script: FakeScript = SCRIPT) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'x', name: 'X' }] }] }),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Underperformer', subcategory: 'x' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes every claim.'),
    'rubrics/behavioral-em.yaml': stringify({ name: rubric().name, categories: ['behavioral'], dimensions: rubric().dimensions }),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const fake = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: script });
  const { runtime, state } = holding(fake);
  const app = createApp({ env: {}, homeDir: dir, content, ai: runtime, practice: { now: () => Date.UTC(2026, 11, 30, 9), random: () => 0 } });
  const post = (path: string, body: unknown) => app.request(`http://localhost/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { post, fake, state };
}

const setup = { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'after-each' };

async function answered(app: Awaited<ReturnType<typeof setupApp>>, change: Record<string, unknown> = {}) {
  const view = SessionViewSchema.parse(await (await app.post('/sessions', { ...setup, ...change })).json());
  await (await app.post(`/sessions/${view.id}/turns`, {})).text();
  await (await app.post(`/sessions/${view.id}/turns`, { answer: 'I had an engineer missing pages.' })).text();
  return view.id;
}

describe('POST /api/sessions/:id/answer-notes', () => {
  it('grades the answer and saves the note with the session', async () => {
    const app = await setupApp();
    const id = await answered(app);

    const res = await app.post(`/sessions/${id}/answer-notes`, { answer: 1 });

    expect(res.status).toBe(200);
    const { note, session } = AnswerNoteResponseSchema.parse(await res.json());
    expect(note).toEqual({ answer: 1, question: 1, score: 3, text: NOTE.note });
    expect(session.answerNotes).toEqual([note]);
  });

  it('does not hold up the next interviewer turn while the note is graded', async () => {
    const app = await setupApp();
    const id = await answered(app);
    app.state.hold = true;

    const pending = app.post(`/sessions/${id}/answer-notes`, { answer: 1 });
    const turn = await (await app.post(`/sessions/${id}/turns`, { answer: 'It got better.' })).text();

    expect(turn).toContain('"type":"done"');
    app.state.release();
    expect((await pending).status).toBe(200);
  });

  it('saves nothing when the grader fails', async () => {
    const app = await setupApp({ ...SCRIPT, complete: { ...SCRIPT.complete, 'grader/answer-note': { fail: 'usage_limit' } } });
    const id = await answered(app);

    const res = await app.post(`/sessions/${id}/answer-notes`, { answer: 1 });

    expect(res.status).toBe(502);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('ai_failed');
  });

  it('grades the report with the same request whether notes and hints were given or not (FR-022)', async () => {
    const prompts: string[] = [];
    for (const help of [false, true]) {
      const app = await setupApp();
      const id = await answered(app);
      if (help) {
        await app.post(`/sessions/${id}/coach-hints`, {});
        await app.post(`/sessions/${id}/answer-notes`, { answer: 1 });
      }
      await app.post(`/sessions/${id}/end`, {});
      await (await app.post(`/sessions/${id}/feedback`, {})).text();
      prompts.push(app.fake.fake!.calls.find((c) => c.promptId === 'grader/system')!.prompt!.replace(/\d{4}-\d{2}-\d{2}[^\n]*/g, ''));
    }
    expect(prompts[1]).toBe(prompts[0]);
  });
});

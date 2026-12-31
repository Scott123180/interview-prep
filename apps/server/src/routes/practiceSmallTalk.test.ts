import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { stringify } from 'yaml';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

// Small talk (028): who may open with it, and what the interviewer is told.
const tempDir = useTempDir();
const SCRIPT: FakeScript = { conversation: { 'interviewer/system': ['Hi! How is your day going?'] } };

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const categories = ['behavioral', 'system-design', 'coding'].map((id) => ({ id, name: id, subcategories: [{ id: `${id}-x`, name: 'X' }] }));
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories }),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement', subcategory: 'behavioral-x' }),
    'personas/friendly-recruiter.md': markdown({ name: 'Friendly recruiter', kind: 'interviewer', pushback: 'low', small_talk: 'Chatty and warm.' }, 'Puts people at ease.'),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes every claim.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 30, 9), random: () => 0 } });
  const post = (path: string, body: unknown) => app.request(`http://localhost/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { post, ai };
}

const setup = { type: 'behavioral', level: 'senior_em', persona: 'friendly-recruiter', pushback: 'low', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end', smallTalk: true };

describe('POST /api/sessions with small talk', () => {
  it('refuses small talk for system design and coding rounds, naming the field', async () => {
    const { post } = await setupApp();
    for (const type of ['system-design', 'coding']) {
      const res = await post('/sessions', { ...setup, type });

      expect(res.status, type).toBe(422);
      const error = ApiErrorSchema.parse(await res.json()).error;
      expect(error.fields?.[0]?.field).toBe('smallTalk');
      expect(error.message).toContain('behavioral, people management and open-ended');
    }
  });

  it("tells the interviewer to open with small talk in the persona's style", async () => {
    const { post, ai } = await setupApp();

    const view = SessionViewSchema.parse(await (await post('/sessions', setup)).json());
    await (await post(`/sessions/${view.id}/turns`, {})).text();

    expect(view.setup.smallTalk).toBe(true);
    const system = ai.fake!.calls.find((c) => c.kind === 'conversation')!.system!;
    expect(system).toContain('Your style: Chatty and warm.');
    expect(ai.fake!.calls.find((c) => c.kind === 'send')!.prompt).toContain('with small talk');
  });

  it('falls back to the persona description for a persona without a small-talk style, and says nothing of small talk when off', async () => {
    const { post, ai } = await setupApp();

    for (const smallTalk of [true, false]) {
      const view = SessionViewSchema.parse(await (await post('/sessions', { ...setup, persona: 'bar-raiser', smallTalk })).json());
      await (await post(`/sessions/${view.id}/turns`, {})).text();
    }

    const [on, off] = ai.fake!.calls.filter((c) => c.kind === 'conversation').map((c) => c.system!);
    expect(on).toContain('in the manner of the persona described above');
    expect(off).not.toContain('Small talk before the interview');
  });
});

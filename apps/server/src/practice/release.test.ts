import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { createPracticeService } from './service.ts';

const tempDir = useTempDir();

async function setup() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { conversation: { 'interviewer/system': ['Hello.'] } } });
  const practice = createPracticeService({ content, ai, smartFilter: async () => undefined, now: () => Date.UTC(2026, 11, 21, 9, 30) });
  const session = await practice.create({ type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end' });
  return { practice, id: session.id };
}

describe('practice release', () => {
  it('says a created session is running and refuses to release it', async () => {
    const { practice, id } = await setup();

    expect(practice.isRunning(id)).toBe(true);
    expect(() => practice.release(id)).toThrow(expect.objectContaining({ code: 'session_active', status: 409 }));
  });

  it('forgets a session once it has ended, so it is read from its file again', async () => {
    const { practice, id } = await setup();
    await practice.end(id);

    practice.release(id);

    expect(practice.isRunning(id)).toBe(false);
    expect((await practice.get(id)).status).toBe('ended-early');
  });

  it('knows nothing of an id it does not hold', async () => {
    const { practice } = await setup();
    expect(practice.isRunning('2026-01-01-behavioral-bar-raiser')).toBe(false);
    expect(() => practice.release('2026-01-01-behavioral-bar-raiser')).not.toThrow();
  });
});

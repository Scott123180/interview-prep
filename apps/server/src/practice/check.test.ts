import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { PracticeSetup } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { PracticeError } from './errors.ts';
import { createPracticeService } from './service.ts';

const tempDir = useTempDir();

async function service() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/g1.md': questionMd({ id: 'g1', title: 'Graph', category: 'coding', subcategory: 'graphs' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
    'personas/northwind-hm.md': markdown({ name: 'Safety HM', kind: 'interviewer', source: 'research', role: 'northwind', sources: ['https://x.example'] }, 'Calm.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
  const practice = createPracticeService({ content, ai, smartFilter: async () => undefined, random: () => 0 });
  return { practice, libraryDir };
}

const setup: PracticeSetup = { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'category' }, length: { kind: 'minutes', minutes: 45 }, feedback: 'end' };

async function refusal(promise: Promise<unknown>): Promise<PracticeError> {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(PracticeError);
  return error as PracticeError;
}

describe('practice.check', () => {
  it('passes a usable setup without creating a session', async () => {
    const { practice, libraryDir } = await service();
    await expect(practice.check(setup)).resolves.toBeUndefined();
    expect(await readdir(libraryDir)).toEqual([]);
  });

  it('refuses what create would refuse, naming the field', async () => {
    const { practice } = await service();
    const cases: [Partial<PracticeSetup>, string, RegExp][] = [
      [{ type: 'nope' }, 'type', /no interview type/],
      [{ persona: 'northwind-hm' }, 'persona', /only for practice for its role/],
      [{ source: { kind: 'category', subcategory: 'failure' } }, 'source', /No questions match/],
      [{ type: 'coding' }, 'source', /No questions match/],
    ];
    for (const [change, field, message] of cases) {
      const error = await refusal(practice.check({ ...setup, ...change }));
      expect(error.fields?.[0]?.field, JSON.stringify(change)).toBe(field);
      expect(error.message).toMatch(message);
    }
  });

  it('accepts notes after each answer and live coach hints for a conversation interview only (029)', async () => {
    const { practice } = await service();
    await expect(practice.check({ ...setup, feedback: 'after-each' })).resolves.toBeUndefined();
    await expect(practice.check({ ...setup, feedback: 'hints' })).resolves.toBeUndefined();
    const error = await refusal(practice.check({ ...setup, type: 'coding', feedback: 'hints' }));
    expect(error.fields?.[0]?.field).toBe('feedback');
  });
});

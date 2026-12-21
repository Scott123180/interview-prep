import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { markdown, writeTree } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { practicedQuestionIds } from './practice.ts';

const tempDir = useTempDir();

describe('practicedQuestionIds', () => {
  it('is empty without a library folder or a sessions folder', async () => {
    const dir = await tempDir();

    expect(await practicedQuestionIds(undefined)).toEqual(new Set());
    expect(await practicedQuestionIds(join(dir, 'missing'))).toEqual(new Set());
    expect(await practicedQuestionIds(dir)).toEqual(new Set());
  });

  it('collects the question ids every session lists', async () => {
    const dir = await tempDir();
    await writeTree(dir, {
      'sessions/2026-12-20-a/session.md': markdown({ questions: ['a', 'b'] }, 'Transcript'),
      'sessions/2026-12-21-b/session.md': markdown({ questions: ['b', 'c'] }, 'Transcript'),
    });

    expect(await practicedQuestionIds(dir)).toEqual(new Set(['a', 'b', 'c']));
  });

  it('ignores sessions without a question list, with bad front matter, and other files', async () => {
    const dir = await tempDir();
    await writeTree(dir, {
      'sessions/one/session.md': markdown({ type: 'behavioral' }, 'x'),
      'sessions/two/session.md': '---\n: [\n---\nx',
      'sessions/three/session.md': markdown({ questions: 'a' }, 'x'),
      'sessions/four/notes.md': markdown({ questions: ['z'] }, 'x'),
      'sessions/five/session.md': markdown({ questions: ['ok', 3] }, 'x'),
      'sessions/stray.md': markdown({ questions: ['y'] }, 'x'),
    });

    expect(await practicedQuestionIds(dir)).toEqual(new Set(['ok']));
  });
});

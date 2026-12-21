import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { parseFrontMatter } from './parse.ts';
import { buildSnapshot } from './snapshot.ts';
import { questionMd, writeBuiltIn } from './testing.ts';
import { slugify, validateQuestionSource } from './validate.ts';

const tempDir = useTempDir();

async function snapshot() {
  const builtInDir = join(await tempDir(), 'content');
  await writeBuiltIn(builtInDir);
  return buildSnapshot({ builtInDir });
}

const src = (text: string) => ({ text, file: '/lib/questions/x.md', path: 'questions/x.md', origin: 'library' as const });

describe('validateQuestionSource', () => {
  it('returns the question a valid file loads as', async () => {
    const result = validateQuestionSource(await snapshot(), src(questionMd({ id: 'x', levels: ['em'] }, 'Why?')));

    expect(result.issues).toEqual([]);
    expect(result.question).toMatchObject({ id: 'x', text: 'Why?', category: 'behavioral', levels: ['em'], source: 'mine', origin: 'library' });
  });

  it('reports unknown taxonomy and scale references by field', async () => {
    const result = validateQuestionSource(await snapshot(), src(questionMd({ subcategory: 'nope', levels: ['em', 'cto'] })));

    expect(result.question).toBeUndefined();
    expect(result.issues.map((i) => i.field)).toEqual(['subcategory', 'levels.1']);
  });

  it('reports an unknown rubric', async () => {
    const result = validateQuestionSource(await snapshot(), src(questionMd({ rubric: 'none' })));

    expect(result.issues.map((i) => i.field)).toEqual(['rubric']);
  });

  it('reports shape problems and an empty text together', async () => {
    const result = validateQuestionSource(await snapshot(), src(questionMd({ tracks: [] }, '')));

    expect(result.issues.map((i) => i.field).sort()).toEqual(['text', 'tracks']);
  });
});

describe('parseFrontMatter', () => {
  it('returns the front matter and the trimmed body', () => {
    expect(parseFrontMatter('---\nid: a\nx: [1]\n---\n\nBody\n')).toEqual({ ok: true, data: { id: 'a', x: [1] }, body: 'Body' });
  });

  it('refuses front matter that is not YAML', () => {
    expect(parseFrontMatter('---js\n{ id: "a" }\n---\nBody').ok).toBe(false);
  });

  it('refuses text with no front matter', () => {
    expect(parseFrontMatter('Body only').ok).toBe(false);
  });
});

describe('slugify', () => {
  it('lowercases and joins words with single hyphens', () => {
    expect(slugify('  Handling a Missed Deadline (v2)! ')).toBe('handling-a-missed-deadline-v2');
  });

  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('???')).toBe('');
  });
});

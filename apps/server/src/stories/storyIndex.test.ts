import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createStoryIndex } from './storyIndex.ts';

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'stories-index-'));
  await mkdir(join(dir, 'stories'));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const story = (title: string) => `---\ntitle: ${title}\n---\n## Situation\nS\n`;

describe('story index', () => {
  it('lists top-level markdown files and skips hidden and other files', async () => {
    await writeFile(join(dir, 'stories', 'b.md'), story('B'));
    await writeFile(join(dir, 'stories', 'a.md'), story('A'));
    await writeFile(join(dir, 'stories', '.hidden.md'), story('H'));
    await writeFile(join(dir, 'stories', 'notes.txt'), 'x');
    const index = createStoryIndex({ libraryDir: () => dir });
    expect((await index.load()).map((s) => s.slug)).toEqual(['a', 'b']);
  });

  it('re-reads only changed files and drops removed ones', async () => {
    const reads: string[] = [];
    await writeFile(join(dir, 'stories', 'a.md'), story('A'));
    await writeFile(join(dir, 'stories', 'b.md'), story('B'));
    const index = createStoryIndex({ libraryDir: () => dir, readText: async (f) => { reads.push(f); return (await import('node:fs/promises')).readFile(f, 'utf8'); } });
    await index.load();
    await writeFile(join(dir, 'stories', 'a.md'), story('A changed by hand'));
    await rm(join(dir, 'stories', 'b.md'));
    const loaded = await index.load();
    expect(reads.filter((f) => f.endsWith('b.md'))).toHaveLength(1);
    expect(loaded.map((s) => s.read.ok && s.read.story.title)).toEqual(['A changed by hand']);
  });

  it('is empty without a library or a stories folder', async () => {
    expect(await createStoryIndex({ libraryDir: () => undefined }).load()).toEqual([]);
    expect(await createStoryIndex({ libraryDir: () => join(dir, 'none') }).load()).toEqual([]);
  });
});

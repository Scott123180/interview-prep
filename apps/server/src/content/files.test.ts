import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { isHiddenWithin, isIgnoredForWatch, readRoot } from './files.ts';
import { writeTree } from './testing.ts';

const tempDir = useTempDir();

const paths = (files: { path: string }[]) => files.map((f) => f.path);

describe('readRoot', () => {
  it('finds each kind of content file in its folder, sorted by path', async () => {
    const root = await tempDir();
    await writeTree(root, {
      'taxonomy.yaml': 'categories: []',
      'scale.yaml': 'tracks: {}',
      'questions/b/deep/nested/q2.md': 'x',
      'questions/a/q1.md': 'x',
      'questions/a/notes.txt': 'ignored',
      'collections/loop.yaml': 'x',
      'collections/other.yml': 'x',
      'rubrics/behavioral.yaml': 'x',
      'personas/bar-raiser.md': 'x',
      'personas/readme.txt': 'ignored',
    });

    const files = await readRoot(root, 'library');

    expect(files.taxonomy?.path).toBe('taxonomy.yaml');
    expect(files.scale?.file).toBe(join(root, 'scale.yaml'));
    expect(paths(files.questions)).toEqual(['questions/a/q1.md', 'questions/b/deep/nested/q2.md']);
    expect(paths(files.collections)).toEqual(['collections/loop.yaml', 'collections/other.yml']);
    expect(paths(files.rubrics)).toEqual(['rubrics/behavioral.yaml']);
    expect(paths(files.personas)).toEqual(['personas/bar-raiser.md']);
    expect(files.questions[0]).toMatchObject({ origin: 'library', text: 'x' });
    expect(files.issues).toEqual([]);
  });

  it('skips hidden files and hidden folders', async () => {
    const root = await tempDir();
    await writeTree(root, { 'questions/.drafts/q.md': 'x', 'questions/a/.q.md': 'x', 'questions/a/q.md': 'x', '.git/questions/x.md': 'x' });

    expect(paths((await readRoot(root, 'library')).questions)).toEqual(['questions/a/q.md']);
  });

  it('follows a symlinked question file', async () => {
    const root = await tempDir();
    await writeTree(root, { 'elsewhere.md': 'linked' });
    await mkdir(join(root, 'questions'));
    await symlink(join(root, 'elsewhere.md'), join(root, 'questions', 'linked.md'));

    expect((await readRoot(root, 'library')).questions[0]?.text).toBe('linked');
  });

  it('returns nothing for a missing root or no root', async () => {
    const root = await tempDir();

    expect((await readRoot(join(root, 'missing'), 'library')).questions).toEqual([]);
    expect(await readRoot(undefined, 'library')).toMatchObject({ questions: [], issues: [] });
  });

  it('reports a file that cannot be read and still reads the others', async () => {
    const root = await tempDir();
    await writeTree(root, { 'questions/locked.md': 'x', 'questions/ok.md': 'x' });
    await chmod(join(root, 'questions/locked.md'), 0o000);

    const files = await readRoot(root, 'library');

    expect(paths(files.questions)).toEqual(['questions/ok.md']);
    expect(files.issues).toEqual([expect.objectContaining({ file: join(root, 'questions/locked.md'), field: '(file)' })]);
  });

  it('reports a folder that cannot be listed and still reads the rest', async () => {
    const root = await tempDir();
    await writeTree(root, { 'questions/q.md': 'x', 'personas/p.md': 'x' });
    await chmod(join(root, 'questions'), 0o000);

    try {
      const files = await readRoot(root, 'library');

      expect(files.questions).toEqual([]);
      expect(paths(files.personas)).toEqual(['personas/p.md']);
      expect(files.issues).toEqual([expect.objectContaining({ file: join(root, 'questions'), field: '(file)', message: expect.stringContaining('cannot be read') })]);
    } finally {
      await chmod(join(root, 'questions'), 0o755);
    }
  });

  it('ignores a folder named like a content file', async () => {
    const root = await tempDir();
    await mkdir(join(root, 'questions', 'odd.md'), { recursive: true });
    await writeFile(join(root, 'questions', 'odd.md', 'q.md'), 'x');

    expect(paths((await readRoot(root, 'library')).questions)).toEqual(['questions/odd.md/q.md']);
  });
});

describe('isHiddenWithin', () => {
  it('looks only at path segments below the root', () => {
    expect(isHiddenWithin('/home/u/.lib/questions/q.md', '/home/u/.lib')).toBe(false);
    expect(isHiddenWithin('/home/u/.lib/questions/.q.md', '/home/u/.lib')).toBe(true);
    expect(isHiddenWithin('/home/u/.lib', '/home/u/.lib')).toBe(false);
  });
});

describe('isIgnoredForWatch', () => {
  const roots = ['/home/u', '/repo/content'];

  it('keeps the roots and their content entries at any depth', () => {
    for (const path of ['/home/u', '/home/u/taxonomy.yaml', '/home/u/scale.yaml', '/home/u/questions', '/home/u/questions/a/b.md', '/repo/content/personas/p.md']) {
      expect(isIgnoredForWatch(path, roots), path).toBe(false);
    }
  });

  it('ignores everything else under a root, so a large library folder is cheap to watch', () => {
    for (const path of ['/home/u/node_modules', '/home/u/Documents/x.md', '/home/u/notes.yaml', '/home/u/questions/.drafts/q.md']) {
      expect(isIgnoredForWatch(path, roots), path).toBe(true);
    }
  });
});

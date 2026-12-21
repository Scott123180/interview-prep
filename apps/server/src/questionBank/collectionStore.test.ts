import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NEVER_PRACTICED_ID } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn, writeTree } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { createCollectionStore } from './collectionStore.ts';
import { BankError } from './errors.ts';

const tempDir = useTempDir();

const QUESTIONS = {
  'questions/a.md': questionMd({ id: 'a' }),
  'questions/b.md': questionMd({ id: 'b' }),
  'questions/c.md': questionMd({ id: 'c', category: 'coding', subcategory: 'graphs' }),
};

async function setup(library: Record<string, string> = {}, builtIn: Record<string, string> = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(builtInDir, { ...QUESTIONS, ...builtIn });
  await writeTree(libraryDir, library);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  return { builtInDir, libraryDir, content, store: createCollectionStore(content) };
}

async function failure(promise: Promise<unknown>): Promise<BankError> {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(BankError);
  return error as BankError;
}

const yamlFile = (data: object) => stringify(data);

describe('list', () => {
  it('summarizes file collections by name, then Never practiced', async () => {
    const { store } = await setup({
      'collections/zeta.yaml': yamlFile({ name: 'Zeta', questions: ['a', 'b'] }),
      'collections/coding.yaml': yamlFile({ name: 'Coding only', kind: 'smart', filter: { category: 'coding' } }),
      'collections/imported.yaml': yamlFile({ name: 'Imported list', kind: 'import', questions: ['c'] }),
    });

    const list = await store.list();

    expect(list.map((c) => [c.name, c.kind, c.questionCount, c.editable, c.deletable])).toEqual([
      ['Coding only', 'smart', 1, false, false],
      ['Imported list', 'import', 1, false, false],
      ['Zeta', 'hand', 2, true, true],
      ['Never practiced', 'smart', 3, false, false],
    ]);
    expect(list[2]).toMatchObject({ id: 'zeta', origin: 'library', path: 'collections/zeta.yaml' });
    expect(list[3]).toEqual({ id: NEVER_PRACTICED_ID, name: 'Never practiced', description: expect.any(String), kind: 'smart', questionCount: 3, editable: false, deletable: false });
  });

  it('counts only questions no session names as never practiced', async () => {
    const { store } = await setup({ 'sessions/s1/session.md': markdown({ questions: ['a'] }, 'x') });

    const never = (await store.list()).find((c) => c.id === NEVER_PRACTICED_ID);

    expect(never?.questionCount).toBe(2);
    const filter = await store.smartFilter(NEVER_PRACTICED_ID);
    expect(filter && ['a', 'b', 'c'].filter((id) => filter({ id } as never))).toEqual(['b', 'c']);
  });

  it('has no smart filter for a file collection id', async () => {
    const { store } = await setup();

    expect(await store.smartFilter('zeta')).toBeUndefined();
  });
});

describe('create', () => {
  it('writes collections/<id>.yaml as an empty hand-made collection', async () => {
    const { store, libraryDir } = await setup();

    const created = await store.create('Northwind loop');

    expect(created).toMatchObject({ id: 'northwind-loop', name: 'Northwind loop', kind: 'hand', questionCount: 0, editable: true, deletable: true });
    expect(await readFile(join(libraryDir, 'collections/northwind-loop.yaml'), 'utf8')).toBe('name: Northwind loop\nkind: hand\nquestions: []\n');
  });

  it('gives a numeric suffix to a name whose id is taken', async () => {
    const { store } = await setup({ 'collections/loop.yml': yamlFile({ name: 'Loop', questions: [] }) });

    expect((await store.create('Loop')).id).toBe('loop-2');
  });

  it('writes a description and the given questions in order when asked', async () => {
    const { store, libraryDir } = await setup();

    const created = await store.create('Imported: a.csv (2026-12-21)', { description: '2 questions imported from a.csv on 2026-12-21.', questions: ['c', 'a'] });

    expect(created).toMatchObject({ id: 'imported-a-csv-2026-12-21', kind: 'hand', questionCount: 2, description: '2 questions imported from a.csv on 2026-12-21.' });
    expect(await readFile(join(libraryDir, 'collections/imported-a-csv-2026-12-21.yaml'), 'utf8')).toBe(
      'name: "Imported: a.csv (2026-12-21)"\ndescription: 2 questions imported from a.csv on 2026-12-21.\nkind: hand\nquestions:\n  - c\n  - a\n',
    );
  });

  it('rejects an empty name', async () => {
    const { store } = await setup();

    expect((await failure(store.create('  '))).fields).toEqual([{ field: 'name', message: expect.any(String) }]);
  });
});

describe('update', () => {
  const LOOP = '# my comment\nname: Loop\nkind: hand\nowner: me\nquestions:\n  - a\n';

  it('adds known questions once, in order, keeping comments and other keys', async () => {
    const { store, libraryDir } = await setup({ 'collections/loop.yaml': LOOP });

    const updated = await store.update('loop', { add: ['c', 'a', 'nope', 'c'] });

    expect(updated.questionCount).toBe(2);
    const text = await readFile(join(libraryDir, 'collections/loop.yaml'), 'utf8');
    expect(text).toBe('# my comment\nname: Loop\nkind: hand\nowner: me\nquestions:\n  - a\n  - c\n');
  });

  it('removes questions', async () => {
    const { store, libraryDir } = await setup({ 'collections/loop.yaml': LOOP });

    await store.update('loop', { remove: ['a'] });

    expect(await readFile(join(libraryDir, 'collections/loop.yaml'), 'utf8')).toContain('questions: []');
  });

  it('renames without changing the id or the file', async () => {
    const { store, libraryDir } = await setup({ 'collections/loop.yaml': LOOP });

    const renamed = await store.update('loop', { name: 'Northwind' });

    expect(renamed).toMatchObject({ id: 'loop', name: 'Northwind', path: 'collections/loop.yaml' });
    expect(await readFile(join(libraryDir, 'collections/loop.yaml'), 'utf8')).toContain('name: Northwind\n');
  });

  it('writes a library copy of a built-in hand-made collection', async () => {
    const builtIn = { 'collections/starter.yaml': yamlFile({ name: 'Starter', questions: ['a'] }) };
    const { store, builtInDir, libraryDir } = await setup({}, builtIn);

    const updated = await store.update('starter', { add: ['b'] });

    expect(updated).toMatchObject({ id: 'starter', origin: 'library', questionCount: 2 });
    expect(await readFile(join(builtInDir, 'collections/starter.yaml'), 'utf8')).toBe(builtIn['collections/starter.yaml']);
    expect(await readFile(join(libraryDir, 'collections/starter.yaml'), 'utf8')).toContain('- b');
  });

  it('keeps the id of a built-in copy whose file name is taken by a file that did not load', async () => {
    const builtIn = { 'collections/starter.yaml': yamlFile({ name: 'Starter', questions: ['a'] }) };
    const { store, libraryDir } = await setup({ 'collections/starter.yaml': 'not: [valid' }, builtIn);

    const updated = await store.update('starter', { add: ['b'] });

    expect(updated).toMatchObject({ id: 'starter', origin: 'library', path: 'collections/starter-2.yaml', questionCount: 2 });
    expect(await readFile(join(libraryDir, 'collections/starter-2.yaml'), 'utf8')).toContain('id: starter');
  });

  it('applies concurrent changes to one collection one after another', async () => {
    const { store } = await setup({ 'collections/loop.yaml': LOOP });

    await Promise.all([store.update('loop', { add: ['b'] }), store.update('loop', { add: ['c'] })]);

    expect((await store.list()).find((c) => c.id === 'loop')?.questionCount).toBe(3);
  });

  it('refuses imported, saved-filter and smart collections', async () => {
    const { store } = await setup({
      'collections/imported.yaml': yamlFile({ name: 'Imported', kind: 'import', questions: ['a'] }),
      'collections/saved.yaml': yamlFile({ name: 'Saved', filter: { category: 'coding' } }),
    });

    for (const id of ['imported', 'saved', NEVER_PRACTICED_ID]) expect((await failure(store.update(id, { name: 'X' }))).code).toBe('read_only');
  });

  it('reports an unknown collection', async () => {
    const { store } = await setup();

    expect((await failure(store.update('nope', { name: 'X' }))).status).toBe(404);
  });
});

describe('remove', () => {
  it('deletes a library hand-made collection file only', async () => {
    const { store, content } = await setup({ 'collections/loop.yaml': yamlFile({ name: 'Loop', questions: ['a'] }) });

    expect(await store.remove('loop')).toEqual({ id: 'loop' });
    expect(content.snapshot().collections).toEqual([]);
    expect(content.getQuestion('a')).toBeDefined();
  });

  it('refuses built-in, smart and unknown collections', async () => {
    const { store } = await setup({}, { 'collections/starter.yaml': yamlFile({ name: 'Starter', questions: ['a'] }) });

    expect((await failure(store.remove('starter'))).code).toBe('read_only');
    expect((await failure(store.remove(NEVER_PRACTICED_ID))).code).toBe('read_only');
    expect((await failure(store.remove('nope'))).status).toBe(404);
  });
});

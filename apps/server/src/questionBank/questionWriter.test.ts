import { existsSync } from 'node:fs';
import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { QuestionDraft } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createContentLibrary, parseFrontMatter } from '../content/index.ts';
import { questionMd, writeBuiltIn, writeTree } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { BankError } from './errors.ts';
import { createQuestionWriter } from './questionWriter.ts';

const tempDir = useTempDir();

const BUILT_IN_A = questionMd({ id: 'a', title: 'Built-in A', follow_ups: ['Why?'] }, 'Tell me about A.');

async function setup(library: Record<string, string> = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(builtInDir, { 'questions/behavioral/conflict/a.md': BUILT_IN_A });
  await writeTree(libraryDir, library);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  return { dir, builtInDir, libraryDir, content, writer: createQuestionWriter(content) };
}

const draft = (overrides: Partial<QuestionDraft> = {}): QuestionDraft => ({
  title: 'Missed deadline',
  text: 'Tell me about a missed deadline.',
  category: 'behavioral',
  subcategory: 'failure',
  tracks: ['em'],
  levels: ['em'],
  tags: [],
  signals: ['Raised the risk early'],
  followUps: [],
  ...overrides,
});

async function failure(promise: Promise<unknown>): Promise<BankError> {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(BankError);
  return error as BankError;
}

const frontMatterOf = async (file: string) => {
  const parsed = parseFrontMatter(await readFile(file, 'utf8'));
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed;
};

describe('create', () => {
  it('writes questions/<category>/<subcategory>/<id>.md as source mine and returns the reloaded question', async () => {
    const { writer, libraryDir, content } = await setup();

    const question = await writer.create(draft());

    expect(question).toMatchObject({ id: 'missed-deadline', origin: 'library', source: 'mine', path: 'questions/behavioral/failure/missed-deadline.md' });
    expect(content.getQuestion('missed-deadline')?.signals).toEqual(['Raised the risk early']);
    const { data, body } = await frontMatterOf(join(libraryDir, question.path));
    expect(data).toMatchObject({ id: 'missed-deadline', category: 'behavioral', subcategory: 'failure', source: 'mine' });
    expect(body).toBe('Tell me about a missed deadline.');
  });

  it('creates the library folder when it does not exist yet', async () => {
    const { writer, libraryDir } = await setup();
    await rm(libraryDir, { recursive: true, force: true });

    const question = await writer.create(draft());

    expect(await readdir(join(libraryDir, 'questions', 'behavioral', 'failure'))).toEqual([`${question.id}.md`]);
  });

  it('takes the id from the text when the title is blank', async () => {
    const { writer } = await setup();

    expect((await writer.create(draft({ title: ' ' }))).id).toBe('tell-me-about-a-missed-deadline');
  });

  it('takes the id from the text when the title has no letters or digits', async () => {
    const { writer } = await setup();

    expect((await writer.create(draft({ title: '???' }))).id).toBe('tell-me-about-a-missed-deadline');
  });

  it('gives a numeric suffix to an id already used, overwriting nothing', async () => {
    const { writer } = await setup();

    const first = await writer.create(draft({ title: 'A' }));
    const second = await writer.create(draft({ title: 'A' }));

    expect([first.id, second.id]).toEqual(['a-2', 'a-3']);
  });

  it('reports invalid fields and writes nothing', async () => {
    const { writer, libraryDir } = await setup();

    const error = await failure(writer.create(draft({ text: ' ', tracks: [] })));

    expect(error.code).toBe('validation_failed');
    expect(error.fields?.map((f) => f.field).sort()).toEqual(['text', 'tracks']);
    expect(await readdir(libraryDir).catch(() => [])).toEqual([]);
  });

  it('reports taxonomy and scale references by field', async () => {
    const { writer } = await setup();

    const error = await failure(writer.create(draft({ subcategory: 'nope', levels: ['cto'] })));

    expect(error.fields?.map((f) => f.field)).toEqual(['subcategory', 'levels']);
  });

  it('asks for a title when neither title nor text has a letter or digit', async () => {
    const { writer } = await setup();

    const error = await failure(writer.create(draft({ title: '???', text: '???' })));

    expect(error.fields).toEqual([{ field: 'title', message: expect.stringContaining('letter or digit') }]);
  });

  it('refuses to write without a library folder', async () => {
    const { builtInDir } = await setup();
    const writer = createQuestionWriter(await createContentLibrary({ builtInDir }));

    expect((await failure(writer.create(draft()))).code).toBe('no_library');
  });
});

describe('update', () => {
  const LIBRARY_Q = questionMd({ id: 'mine', title: 'Mine', owner: 'me' }, 'My text.');

  it('rewrites a library question in place', async () => {
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/mine.md': LIBRARY_Q });

    const question = await writer.update('mine', draft({ title: 'Mine, edited', category: 'behavioral', subcategory: 'conflict' }));

    expect(question).toMatchObject({ id: 'mine', title: 'Mine, edited', path: 'questions/behavioral/conflict/mine.md' });
    expect(await readdir(join(libraryDir, 'questions', 'behavioral', 'conflict'))).toEqual(['mine.md']);
  });

  it('moves the file when the category or subcategory changes', async () => {
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/mine.md': LIBRARY_Q });

    const question = await writer.update('mine', draft({ subcategory: 'failure' }));

    expect(question.path).toBe('questions/behavioral/failure/mine.md');
    expect(await readdir(join(libraryDir, 'questions', 'behavioral', 'conflict'))).toEqual([]);
  });

  it('keeps unknown keys and the fields the form does not edit', async () => {
    const text = questionMd({ id: 'mine', owner: 'me', source: 'imported', starter_code: 'def f():', tests: [{ input: '1', expected: '2' }] }, 'My text.');
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/mine.md': text });

    await writer.update('mine', draft({ subcategory: 'conflict' }));

    const { data } = await frontMatterOf(join(libraryDir, 'questions/behavioral/conflict/mine.md'));
    expect(data).toMatchObject({ owner: 'me', source: 'imported', starter_code: 'def f():', tests: [{ input: '1', expected: '2' }] });
  });

  it('keeps a title derived from the text derived when the edit leaves it unchanged', async () => {
    const { writer, libraryDir, content } = await setup({ 'questions/behavioral/conflict/plain.md': questionMd({ id: 'plain' }, 'Tell me about a plain question.') });
    const title = content.getQuestion('plain')!.title;

    await writer.update('plain', draft({ title, text: 'Tell me about a plain question.', subcategory: 'conflict' }));

    const { data } = await frontMatterOf(join(libraryDir, 'questions/behavioral/conflict/plain.md'));
    expect(data).not.toHaveProperty('title');
  });

  it('writes a library copy of a built-in question with the same id and leaves the built-in file unchanged', async () => {
    const { writer, builtInDir, content } = await setup();

    const question = await writer.update('a', draft({ title: 'Built-in A', followUps: ['Why?', 'What then?'], subcategory: 'conflict' }));

    expect(question).toMatchObject({ id: 'a', origin: 'library', source: 'built-in', path: 'questions/behavioral/conflict/a.md' });
    expect(await readFile(join(builtInDir, 'questions/behavioral/conflict/a.md'), 'utf8')).toBe(BUILT_IN_A);
    expect(content.listQuestions({}).ok && content.snapshot().questions.filter((q) => q.id === 'a')).toHaveLength(1);
  });

  it('keeps the coding problem of a built-in question in its library copy (021)', async () => {
    const coding = { function: 'f', languages: { python: { signature: 'def f()', starter: 'def f():\n    pass\n' }, typescript: { signature: 'function f()', starter: 'export function f() {}\n' } }, examples: [{ args: [], expected: 1 }], hidden: [{ args: [], expected: 1 }], hints: ['a', 'b', 'c'] };
    const { writer, libraryDir, builtInDir, content } = await setup();
    await writeBuiltIn(builtInDir, { 'questions/behavioral/conflict/a.md': questionMd({ id: 'a', title: 'Built-in A', coding }, 'Tell me about A.') });
    await content.reload();

    await writer.update('a', draft({ title: 'Built-in A', subcategory: 'conflict' }));

    const { data } = await frontMatterOf(join(libraryDir, 'questions/behavioral/conflict/a.md'));
    expect(data.coding).toEqual(coding);
  });

  it('keeps why, pitfalls and references of a built-in question in its library copy (032)', async () => {
    const research = { why_asked: 'To see self-awareness.', pitfalls: ['Fake weakness'], references: [{ title: 'Radical Candor', author: 'Kim Scott', year: 2017 }] };
    const { writer, libraryDir, builtInDir, content } = await setup();
    await writeBuiltIn(builtInDir, { 'questions/behavioral/conflict/a.md': questionMd({ id: 'a', title: 'Built-in A', ...research }, 'Tell me about A.') });
    await content.reload();

    const question = await writer.update('a', draft({ title: 'Built-in A, edited', subcategory: 'conflict' }));

    const { data } = await frontMatterOf(join(libraryDir, 'questions/behavioral/conflict/a.md'));
    expect(data).toMatchObject(research);
    expect(question).toMatchObject({ whyAsked: 'To see self-awareness.', pitfalls: ['Fake weakness'], references: research.references });
  });

  it('keeps keys of a reference that the loader does not know (032 FR-010)', async () => {
    const references = [{ title: 'Radical Candor', author: 'Kim Scott', note: 'chapter 3' }];
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/a.md': questionMd({ id: 'a', title: 'A', references }, 'Tell me about A.') });

    await writer.update('a', draft({ title: 'A, edited', subcategory: 'conflict' }));

    const { data } = await frontMatterOf(join(libraryDir, 'questions/behavioral/conflict/a.md'));
    expect(data.references).toEqual(references);
  });

  it('suffixes the file name of a copy when the name is taken, keeping the id', async () => {
    const other = questionMd({ id: 'other' }, 'Other.');
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/a.md': other });

    const question = await writer.update('a', draft({ subcategory: 'conflict' }));

    expect(question).toMatchObject({ id: 'a', path: 'questions/behavioral/conflict/a-2.md' });
    expect(await readFile(join(libraryDir, 'questions/behavioral/conflict/a.md'), 'utf8')).toBe(other);
  });

  it('leaves the file unchanged when the draft is invalid', async () => {
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict/mine.md': LIBRARY_Q });

    expect((await failure(writer.update('mine', draft({ text: '' })))).code).toBe('validation_failed');
    expect(await readFile(join(libraryDir, 'questions/behavioral/conflict/mine.md'), 'utf8')).toBe(LIBRARY_Q);
  });

  it('reports an unknown id', async () => {
    const { writer } = await setup();

    expect((await failure(writer.update('nope', draft()))).status).toBe(404);
  });
});

describe('remove', () => {
  it('deletes a library question file', async () => {
    const { writer, libraryDir, content } = await setup({ 'questions/x/mine.md': questionMd({ id: 'mine' }) });

    expect(await writer.remove('mine')).toEqual({ id: 'mine', restored: null });
    expect(content.getQuestion('mine')).toBeUndefined();
    expect(await readdir(join(libraryDir, 'questions', 'x'))).toEqual([]);
  });

  it('brings the built-in question back when its library copy is deleted', async () => {
    const { writer, content } = await setup({ 'questions/a.md': questionMd({ id: 'a', title: 'My A' }) });

    expect(await writer.remove('a')).toEqual({ id: 'a', restored: 'built-in' });
    expect(content.getQuestion('a')).toMatchObject({ origin: 'built-in', title: 'Built-in A' });
  });

  it('refuses to delete a built-in question', async () => {
    const { writer } = await setup();

    expect((await failure(writer.remove('a'))).code).toBe('read_only');
  });

  it('reports an unknown id', async () => {
    const { writer } = await setup();

    expect((await failure(writer.remove('nope'))).status).toBe(404);
  });
});

describe('check', () => {
  it('returns field errors for values the loader would reject, and none for a valid draft', async () => {
    const { writer } = await setup();

    expect(writer.check(draft())).toEqual([]);
    expect(writer.check(draft({ levels: ['wizard'] }))).toEqual([{ field: 'levels', message: expect.stringContaining('wizard') }]);
  });

  it('writes nothing', async () => {
    const { writer, libraryDir } = await setup();

    writer.check(draft());

    expect(existsSync(libraryDir)).toBe(false);
  });
});

describe('createMany', () => {
  it('writes every item as source imported and reloads once', async () => {
    const { writer, libraryDir, content } = await setup();
    let reloads = 0;
    const reload = content.reload.bind(content);
    content.reload = async () => {
      reloads++;
      return reload();
    };

    const questions = await writer.createMany([{ draft: draft() }, { draft: draft({ title: 'Peer fight', subcategory: 'conflict' }) }], 'imported');

    expect(questions.map((q) => [q.id, q.source, q.path])).toEqual([
      ['missed-deadline', 'imported', 'questions/behavioral/failure/missed-deadline.md'],
      ['peer-fight', 'imported', 'questions/behavioral/conflict/peer-fight.md'],
    ]);
    expect(reloads).toBe(1);
    expect((await frontMatterOf(join(libraryDir, questions[0]!.path))).data.source).toBe('imported');
  });

  it('gives each item an id free in the index, the batch and on disk, never replacing a question', async () => {
    const { writer, content } = await setup({ 'questions/x/missed-deadline-2.txt': '', 'questions/behavioral/failure/missed-deadline-3.md': 'not a question' });

    const questions = await writer.createMany([{ draft: draft({ title: 'A' }) }, { draft: draft() }, { draft: draft() }, { draft: draft() }], 'imported');

    expect(questions.map((q) => q.id)).toEqual(['a-2', 'missed-deadline', 'missed-deadline-2', 'missed-deadline-4']);
    expect(content.getQuestion('a')?.title).toBe('Built-in A');
  });

  it('uses a well-formed free preferred id, and ignores a malformed one', async () => {
    const { writer } = await setup();

    const questions = await writer.createMany(
      [
        { draft: draft(), preferredId: 'my-id' },
        { draft: draft({ title: 'Other' }), preferredId: '../../etc/passwd' },
        { draft: draft({ title: 'Third' }), preferredId: 'a' },
      ],
      'imported',
    );

    expect(questions.map((q) => q.id)).toEqual(['my-id', 'other', 'a-2']);
  });

  it('writes extra front matter keys, which an edit in the form keeps (018: unverified research questions)', async () => {
    const { writer, libraryDir } = await setup();

    const [question] = await writer.createMany([{ draft: draft(), extra: { verified: false, source_url: 'https://reports.example/q' } }], 'research');

    expect(question).toMatchObject({ source: 'research', verified: false, sourceUrl: 'https://reports.example/q' });
    const edited = await writer.update(question!.id, draft({ title: 'Edited title' }));
    expect(edited).toMatchObject({ title: 'Edited title', source: 'research', verified: false, sourceUrl: 'https://reports.example/q' });
    expect((await frontMatterOf(join(libraryDir, edited.path))).data).toMatchObject({ verified: false, source_url: 'https://reports.example/q' });
  });

  it('caps a long preferred id at 60 characters', async () => {
    const { writer } = await setup();

    const [question] = await writer.createMany([{ draft: draft(), preferredId: Array.from({ length: 60 }, () => 'word').join('-') }], 'imported');

    expect(question!.id.length).toBeLessThanOrEqual(60);
  });

  it('takes the whole batch back out when a written question does not load from its own file', async () => {
    // A library file that does not load (unknown subcategory) already claims the id `clash`, in a folder that sorts first.
    const { writer, libraryDir, content } = await setup({ 'questions/aaa/clash.md': questionMd({ id: 'clash', subcategory: 'nope' }) });

    const error = await failure(writer.createMany([{ draft: draft({ title: 'Fine one' }) }, { draft: draft(), preferredId: 'clash' }], 'imported'));

    expect(error.code).toBe('write_failed');
    expect(content.getQuestion('fine-one')).toBeUndefined();
    expect(existsSync(join(libraryDir, 'questions/behavioral/failure/fine-one.md'))).toBe(false);
  });

  it('refuses the whole batch when any item is invalid, naming the item and field', async () => {
    const { writer, libraryDir } = await setup();

    const error = await failure(writer.createMany([{ draft: draft() }, { draft: draft({ subcategory: 'nope' }) }], 'imported'));

    expect(error.code).toBe('validation_failed');
    expect(error.fields).toEqual([{ field: 'items.1.subcategory', message: expect.stringContaining('nope') }]);
    expect(existsSync(libraryDir)).toBe(false);
  });

  it('removes the files it wrote when a later write fails', async () => {
    const { writer, libraryDir } = await setup({ 'questions/behavioral/conflict': '' });

    const error = await failure(writer.createMany([{ draft: draft() }, { draft: draft({ title: 'Peer', subcategory: 'conflict' }) }], 'imported'));

    expect(error.code).toBe('write_failed');
    expect(await readdir(join(libraryDir, 'questions', 'behavioral', 'failure'))).toEqual([]);
  });
});

describe('removeMany', () => {
  it('removes library files and reloads', async () => {
    const { writer, content } = await setup();
    const questions = await writer.createMany([{ draft: draft() }, { draft: draft({ title: 'Other' }) }], 'imported');

    await writer.removeMany(questions.map((q) => q.id));

    expect(content.getQuestion('missed-deadline')).toBeUndefined();
    expect(content.getQuestion('other')).toBeUndefined();
  });
});

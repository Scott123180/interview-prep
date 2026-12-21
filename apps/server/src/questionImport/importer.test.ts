import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ConfirmItem } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { createContentLibrary } from '../content/index.ts';
import { questionMd, writeBuiltIn } from '../content/testing.ts';
import { BankError, type CollectionStore, createCollectionStore, createQuestionWriter } from '../questionBank/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createImporter } from './importer.ts';

const tempDir = useTempDir();
const NOW = () => new Date(2026, 11, 21, 23, 30);

async function setup(collections?: CollectionStore) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(join(dir, 'content'), { 'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict' }, 'Tell me about a conflict with a peer.') });
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir });
  const writer = createQuestionWriter(content);
  const importer = createImporter({ content, writer, collections: collections ?? createCollectionStore(content), now: NOW });
  return { libraryDir, content, importer };
}

const item = (text: string, extra: Partial<ConfirmItem['draft']> = {}): ConfirmItem => ({
  draft: { text, category: 'behavioral', subcategory: 'conflict', tracks: ['em', 'ic'], levels: [], tags: [], signals: [], followUps: [], ...extra },
});

describe('preview', () => {
  it('previews against the current taxonomy, questions and field rules', async () => {
    const { importer } = await setup();

    const result = importer.preview({ files: [{ path: 'a.csv', size: 1, text: 'text,category,levels\nTell me about a CONFLICT with a peer,behavioral,\nNew one,behavioral,wizard\n' }] });

    expect(result.rows.map((r) => r.status)).toEqual(['duplicate', 'error']);
    expect(result.rows[1]!.errors[0]).toMatchObject({ field: 'levels' });
  });
});

describe('confirm', () => {
  it('writes the questions and a hand-made collection named after the source and the date', async () => {
    const { importer, libraryDir, content } = await setup();

    const result = await importer.confirm({ source: 'em-questions.csv', items: [item('First one'), item('Second one', { subcategory: 'failure', id: 'my-second' })] });

    expect(result.questions).toEqual([
      { id: 'first-one', title: 'First one', path: 'questions/behavioral/conflict/first-one.md' },
      { id: 'my-second', title: 'Second one', path: 'questions/behavioral/failure/my-second.md' },
    ]);
    expect(result.folders).toEqual(['questions/behavioral/conflict', 'questions/behavioral/failure']);
    expect(result.collection).toMatchObject({ name: 'Imported: em-questions.csv (2026-12-21)', kind: 'hand', questionCount: 2 });
    const file = parse(await readFile(join(libraryDir, result.collection.path!), 'utf8'));
    expect(file).toEqual({ name: 'Imported: em-questions.csv (2026-12-21)', description: '2 questions imported from em-questions.csv on 2026-12-21.', kind: 'hand', questions: ['first-one', 'my-second'] });
    expect(content.getQuestion('first-one')?.source).toBe('imported');
  });

  it('cleans the source label', async () => {
    const { importer } = await setup();

    const result = await importer.confirm({ source: `bad\u0000\nname${'x'.repeat(100)}`, items: [item('Only one')] });

    expect(result.collection.name).toBe(`Imported: bad name${'x'.repeat(72)} (2026-12-21)`);
    expect(result.collection.description).toContain('1 question imported from');
  });

  it('passes validation errors through and writes nothing', async () => {
    const { importer, content } = await setup();

    const error = await importer.confirm({ source: 'a.csv', items: [item('Fine'), item('Bad', { levels: ['wizard'] })] }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BankError);
    expect((error as BankError).fields).toEqual([{ field: 'items.1.levels', message: expect.any(String) }]);
    expect(content.getQuestion('fine')).toBeUndefined();
  });

  it('removes the written questions when the collection cannot be created', async () => {
    const failing = { create: async () => Promise.reject(new BankError('write_failed', 'Disk full.', 500)) } as unknown as CollectionStore;
    const { importer, content } = await setup(failing);

    await expect(importer.confirm({ source: 'a.csv', items: [item('Fine')] })).rejects.toThrow('Disk full.');

    expect(content.getQuestion('fine')).toBeUndefined();
  });
});

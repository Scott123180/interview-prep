import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { renderItemFile } from './itemFile.ts';
import { createItemStore } from './scan.ts';
import { EML, makeItem } from './testing.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');

async function setup() {
  const dir = join(await tempDir(), 'inbox');
  await mkdir(dir, { recursive: true });
  return { dir, store: createItemStore({ now: () => NOW }) };
}

describe('item store scan', () => {
  it('lists item files and picks up saved files as watch items, moving the originals to done/', async () => {
    const { dir, store } = await setup();
    const existing = makeItem({ file: join(dir, '2026-12-20-notes.md'), id: '2026-12-20-notes', title: 'Notes' });
    await writeFile(existing.file, renderItemFile(existing));
    await writeFile(join(dir, 'larkspur.eml'), EML);
    await writeFile(join(dir, 'hm-call.txt'), 'HM call: cares about on-call.');
    const { items, issues } = await store.scan(dir);
    expect(issues).toEqual([]);
    expect(items.map((i) => [i.id, i.source, i.fileName]).sort()).toEqual([
      ['2026-12-20-notes', 'paste', null],
      ['2026-12-21-hm-call', 'watch', 'hm-call.txt'],
      ['2026-12-21-phone-screen-with-larkspur', 'watch', 'larkspur.eml'],
    ]);
    expect((await readdir(join(dir, 'done'))).sort()).toEqual(['hm-call.txt', 'larkspur.eml']);
    expect(await readFile(join(dir, '2026-12-21-hm-call.md'), 'utf8')).toContain('HM call: cares about on-call.');
    expect((await store.scan(dir)).items).toHaveLength(3);
  });

  it('numbers an original whose name is taken in done/', async () => {
    const { dir, store } = await setup();
    await mkdir(join(dir, 'done'));
    await writeFile(join(dir, 'done', 'notes.txt'), 'old');
    await writeFile(join(dir, 'notes.txt'), 'new notes');
    await store.scan(dir);
    expect((await readdir(join(dir, 'done'))).sort()).toEqual(['notes-2.txt', 'notes.txt']);
  });

  it('leaves hidden files, folders and the change log alone, and reports unsupported files without moving them', async () => {
    const { dir, store } = await setup();
    await writeFile(join(dir, '.DS_Store'), 'x');
    await writeFile(join(dir, 'changes.jsonl'), '');
    await mkdir(join(dir, 'drafts'));
    await writeFile(join(dir, 'offer.docx'), 'x');
    const { items, issues } = await store.scan(dir);
    expect(items).toEqual([]);
    expect(issues).toEqual([{ file: join(dir, 'offer.docx'), field: '(file)', message: '“offer.docx” is not a .txt, .md, .eml or .pdf file.' }]);
    expect((await readdir(dir)).sort()).toEqual(['.DS_Store', 'changes.jsonl', 'drafts', 'offer.docx']);
  });

  it('reports an invalid item file without touching it, and re-reads it once fixed', async () => {
    const { dir, store } = await setup();
    const item = makeItem({ file: join(dir, `${makeItem().id}.md`) });
    const broken = renderItemFile(item).replace('source: paste', 'source: email');
    await writeFile(item.file, broken);
    expect((await store.scan(dir)).issues).toEqual([{ file: item.file, field: 'source', message: expect.any(String) }]);
    expect(await readFile(item.file, 'utf8')).toBe(broken);
    await writeFile(item.file, renderItemFile(item));
    expect((await store.scan(dir)).items).toHaveLength(1);
  });

  it('answers nothing without a folder, and an empty list for a missing one', async () => {
    const { dir, store } = await setup();
    expect(await store.scan(undefined)).toEqual({ items: [], issues: [] });
    expect(await store.scan(join(dir, 'missing'))).toEqual({ items: [], issues: [] });
  });
});

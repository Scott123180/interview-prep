import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OfferFileSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createOfferFiles, readOfferText, renderOffer } from './file.ts';

const tempDir = useTempDir();

async function files() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir });
  return { offers: createOfferFiles(content), libraryDir, folder: join(libraryDir, 'offers') };
}

const NORTHWIND = OfferFileSchema.parse({
  role: 'northwind', level_name: 'Senior EM', base: 245000, bonus_percent: 15, equity: { kind: 'rsu', value: 600000 }, sign_on: 40000,
  team_match: true, decide_by: '2027-01-30', created: '2026-12-30T10:00:00.000Z', updated: '2026-12-30T10:00:00.000Z',
});

describe('offer file text', () => {
  it('renders snake_case keys under a header, leaves out absent fields, and reads back the same offer', () => {
    // Act
    const text = renderOffer(NORTHWIND);
    // Assert
    expect(text.startsWith('# An offer (024)')).toBe(true);
    expect(text).toContain('bonus_percent: 15');
    expect(text).toContain('cliff_months: 12');
    expect(text).not.toContain('notes');
    expect(readOfferText(text, 'offers/northwind.yaml')).toEqual({ ok: true, offer: NORTHWIND });
  });

  it('names the file and the dotted field of a bad value', () => {
    expect(readOfferText('role: northwind\nequity:\n  kind: rsu\n  value: -3\n', 'offers/northwind.yaml')).toEqual({
      ok: false, issue: { file: 'offers/northwind.yaml', field: 'equity.value', message: 'Use 0 or more.' },
    });
  });

  it('reports text that is not YAML as the whole file', () => {
    const read = readOfferText('role: [unclosed', 'offers/x.yaml');
    expect(read.ok).toBe(false);
    expect(!read.ok && read.issue.field).toBe('(file)');
  });
});

describe('offer files in the library', () => {
  it('writes, lists and removes offers, skipping priorities.yaml', async () => {
    // Arrange
    const { offers, folder } = await files();
    // Act
    await offers.write(NORTHWIND);
    await offers.writePriorities(['scope', 'team'], '2026-12-30T10:00:00.000Z');
    const listed = await offers.list();
    // Assert
    expect(listed.issues).toEqual([]);
    expect(listed.offers.map((o) => [o.offer.role, o.file])).toEqual([['northwind', join(folder, 'northwind.yaml')]]);
    expect((await offers.read('northwind'))?.text).toBe(renderOffer(NORTHWIND));
    await offers.remove('northwind');
    expect(await offers.read('northwind')).toBeUndefined();
  });

  it('lists an unreadable file as an issue and keeps the readable ones', async () => {
    const { offers, folder } = await files();
    await offers.write(NORTHWIND);
    await writeFile(join(folder, 'ferrous.yaml'), 'role: ferrous\nbase: lots\n');
    const listed = await offers.list();
    expect(listed.offers).toHaveLength(1);
    expect(listed.issues).toEqual([{ file: join(folder, 'ferrous.yaml'), field: 'base', message: 'Use a number.' }]);
  });

  it('lists nothing without a folder, and reads priorities as none', async () => {
    const { offers } = await files();
    expect(await offers.list()).toEqual({ offers: [], issues: [] });
    expect(await offers.priorities()).toEqual({ priorities: [], issue: null });
  });

  it('stores priorities in list order, each once', async () => {
    const { offers, folder } = await files();
    await offers.writePriorities(['remote', 'level', 'remote'], '2026-12-30T10:00:00.000Z');
    expect((await offers.priorities()).priorities).toEqual(['level', 'remote']);
    expect(await readFile(join(folder, 'priorities.yaml'), 'utf8')).toContain('# What matters to you (024)');
  });

  it('names the priorities.yaml-safe file for a role slugged priorities', async () => {
    const { offers, folder } = await files();
    await offers.write({ ...NORTHWIND, role: 'priorities' });
    expect((await offers.list()).offers[0]?.file).toBe(join(folder, 'priorities--offer.yaml'));
  });

  it('refuses a role that is not a slug, so no path reaches outside offers/', async () => {
    const { offers } = await files();
    await expect(offers.read('../roles/acme/role')).rejects.toMatchObject({ code: 'not_found', status: 404 });
    await expect(offers.remove('../roles/acme/role')).rejects.toMatchObject({ code: 'not_found' });
  });

  it('lists a file whose name does not match its role as an issue', async () => {
    const { offers, folder } = await files();
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'acme.yaml'), renderOffer({ ...NORTHWIND, role: 'beta' }));
    expect(await offers.list()).toEqual({ offers: [], issues: [{ file: join(folder, 'acme.yaml'), field: 'role', message: 'The role must match the file name: name the file beta.yaml.' }] });
  });
});

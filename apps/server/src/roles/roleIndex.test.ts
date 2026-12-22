import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createRoleIndex } from './roleIndex.ts';

const tempDir = useTempDir();

async function writeRole(library: string, slug: string, text: string) {
  await mkdir(join(library, 'roles', slug), { recursive: true });
  await writeFile(join(library, 'roles', slug, 'role.yaml'), text);
}

const yaml = (company: string, stage = 'applied') => `company: ${company}\ntitle: EM\ntrack: em\nstage: ${stage}\n`;

async function setup() {
  const library = await tempDir();
  const reads: string[] = [];
  const index = createRoleIndex({
    libraryDir: () => library,
    readText: async (file) => {
      reads.push(file);
      const { readFile } = await import('node:fs/promises');
      return readFile(file, 'utf8');
    },
  });
  return { library, index, reads };
}

describe('createRoleIndex', () => {
  it('lists valid role folders and skips hidden, non-slug and role-less folders', async () => {
    const { library, index } = await setup();
    await writeRole(library, 'acme-em', yaml('Acme'));
    await writeRole(library, '.hidden', yaml('Hidden'));
    await writeRole(library, 'Not A Slug', yaml('Bad'));
    await mkdir(join(library, 'roles', 'empty-folder'), { recursive: true });
    const roles = await index.load();
    expect(roles.map((r) => r.slug)).toEqual(['acme-em']);
    expect(roles[0]!.read).toMatchObject({ ok: true, role: { company: 'Acme' } });
  });

  it('reports an invalid role.yaml as an issue naming the file and field', async () => {
    const { library, index } = await setup();
    await writeRole(library, 'broken', 'company: Acme\ntitle: EM\ntrack: em\nstage: onsite\n');
    const [role] = await index.load();
    expect(role!.read).toEqual({ ok: false, issue: expect.objectContaining({ file: join(library, 'roles', 'broken', 'role.yaml'), field: 'stage' }) });
  });

  it('picks up an edited file and a removed folder, and does not re-read unchanged files', async () => {
    const { library, index, reads } = await setup();
    await writeRole(library, 'acme-em', yaml('Acme'));
    await writeRole(library, 'beta-em', yaml('Beta'));
    await index.load();
    expect(reads).toHaveLength(2);
    await index.load();
    expect(reads).toHaveLength(2);
    await writeRole(library, 'acme-em', yaml('Acme', 'offer') + 'notes: changed by hand\n');
    await rm(join(library, 'roles', 'beta-em'), { recursive: true });
    const roles = await index.load();
    expect(roles.map((r) => r.read.ok && r.read.role.stage)).toEqual(['offer']);
    expect(reads).toHaveLength(3);
  });

  it('is empty without a library folder or a roles folder', async () => {
    expect(await createRoleIndex({ libraryDir: () => undefined }).load()).toEqual([]);
    const { index } = await setup();
    expect(await index.load()).toEqual([]);
  });
});

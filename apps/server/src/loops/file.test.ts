import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { LoopFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createLoopFiles } from './file.ts';

const tempDir = useTempDir();

async function files() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir });
  return { loops: createLoopFiles(content), libraryDir };
}

const body: Omit<LoopFile, 'id'> = {
  created: '2026-12-30T09:00:00.000Z',
  role: 'northwind',
  level: 'senior_em',
  length: { minutes: 45 },
  rounds: [{ name: 'Values', type: 'behavioral', persona: 'bar-raiser' }],
};

describe('loop files', () => {
  it('creates loops/<date>-<slug>-loop.yaml, then -2 when taken, and reads them back', async () => {
    const { loops, libraryDir } = await files();
    const first = await loops.create('2026-12-30', 'northwind', body);
    const second = await loops.create('2026-12-30', 'northwind', body);
    expect([first.id, second.id]).toEqual(['2026-12-30-northwind-loop', '2026-12-30-northwind-loop-2']);
    expect(await readFile(join(libraryDir, 'loops', `${first.id}.yaml`), 'utf8')).toContain('name: Values');
    expect(await loops.read(first.id)).toEqual({ ok: true, loop: { ...body, id: first.id }, file: join(libraryDir, 'loops', `${first.id}.yaml`) });
  });

  it('writes a changed loop and removes one', async () => {
    const { loops } = await files();
    const loop = await loops.create('2026-12-30', 'em', body);
    const changed = { ...loop, rounds: [{ ...loop.rounds[0]!, session: '2026-12-30-behavioral-bar-raiser' }] };
    await loops.write(changed);
    expect(await loops.read(loop.id)).toMatchObject({ ok: true, loop: changed });
    await loops.remove(loop.id);
    expect(await loops.read(loop.id)).toEqual({ ok: false, missing: true });
  });

  it('names the file and the field of an invalid loop, and treats unknown ids as missing', async () => {
    const { loops, libraryDir } = await files();
    await mkdir(join(libraryDir, 'loops'));
    await writeFile(join(libraryDir, 'loops', 'bad-loop.yaml'), 'id: bad-loop\ncreated: 2026-12-30T09:00:00.000Z\nlevel: senior_em\nlength: { minutes: 45 }\nrounds:\n  - { name: Values, persona: bar-raiser }\n');
    expect(await loops.read('bad-loop')).toEqual({ ok: false, issue: { file: join(libraryDir, 'loops', 'bad-loop.yaml'), field: 'rounds.0.type', message: expect.any(String) } });
    expect(await loops.read('../etc')).toEqual({ ok: false, missing: true });
    expect(await loops.read('nope')).toEqual({ ok: false, missing: true });
  });
});

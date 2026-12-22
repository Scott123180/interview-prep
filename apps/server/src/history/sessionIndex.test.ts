import { readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createSessionIndex } from './sessionIndex.ts';
import { feedbackMd, sessionMd, writeSessions } from './testing.ts';

const tempDir = useTempDir();
const A = '2026-12-09-behavioral-hiring-manager';
const B = '2026-12-10-behavioral-bar-raiser';

async function setup(files: Record<string, string>) {
  const libraryDir = await tempDir();
  await writeSessions(libraryDir, files);
  const readText = vi.fn((file: string) => readFile(file, 'utf8'));
  const index = createSessionIndex({ libraryDir: () => libraryDir, readText });
  return { libraryDir, index, readText };
}

const ids = (sessions: { id: string }[]) => sessions.map((s) => s.id).sort();

describe('createSessionIndex', () => {
  it('lists every valid session folder with its parsed record and search text', async () => {
    const { index } = await setup({ [`${A}/session.md`]: sessionMd({ id: A }) });
    const [session] = await index.load();
    expect(session!.id).toBe(A);
    expect(session!.read.ok && session!.read.record.frontMatter.persona).toBe('hiring-manager');
    expect(session!.text).toContain('Leading an incident\n');
    expect(session!.text).toContain('canary rollout');
    expect(session!.folded).toBe(session!.folded.toLowerCase());
    expect(session!.report).toBeUndefined();
  });

  it('skips hidden folders, names that are not session ids and folders without session.md', async () => {
    const { index } = await setup({
      [`${A}/session.md`]: sessionMd({ id: A }),
      '.git/session.md': sessionMd({ id: A }),
      'Not An Id/session.md': sessionMd({ id: A }),
      [`${B}/scratchpad.md`]: 'notes',
    });
    expect(ids(await index.load())).toEqual([A]);
  });

  it('keeps an invalid session.md as an issue naming the file and the field', async () => {
    const { index, libraryDir } = await setup({ [`${A}/session.md`]: sessionMd({ id: A, level: 'Senior EM' }) });
    const [session] = await index.load();
    expect(session!.read).toEqual({ ok: false, issue: { file: join(libraryDir, 'sessions', A, 'session.md'), field: 'level', message: expect.any(String) } });
  });

  it('reads feedback.md as ready or invalid', async () => {
    const { index } = await setup({
      [`${A}/session.md`]: sessionMd({ id: A }),
      [`${A}/feedback.md`]: feedbackMd(A),
      [`${B}/session.md`]: sessionMd({ id: B }),
      [`${B}/feedback.md`]: feedbackMd(B, 'maybe'),
    });
    const byId = new Map((await index.load()).map((s) => [s.id, s]));
    expect(byId.get(A)!.report?.ok && byId.get(A)!.report).toMatchObject({ ok: true, report: { signal: 'lean-hire' } });
    expect(byId.get(B)!.report).toMatchObject({ ok: false, issue: { field: 'signal' } });
  });

  it('picks up an edited report, a new folder and a removed folder on the next load', async () => {
    const { index, libraryDir } = await setup({ [`${A}/session.md`]: sessionMd({ id: A }), [`${A}/feedback.md`]: feedbackMd(A) });
    await index.load();
    await writeFile(join(libraryDir, 'sessions', A, 'feedback.md'), feedbackMd(A, 'strong-hire', [5, 5]));
    await writeSessions(libraryDir, { [`${B}/session.md`]: sessionMd({ id: B }) });
    const second = await index.load();
    expect(ids(second)).toEqual([A, B]);
    expect(second.find((s) => s.id === A)!.report).toMatchObject({ ok: true, report: { signal: 'strong-hire' } });
    await rm(join(libraryDir, 'sessions', A), { recursive: true });
    expect(ids(await index.load())).toEqual([B]);
  });

  it('does not read unchanged files again', async () => {
    const { index, readText, libraryDir } = await setup({ [`${A}/session.md`]: sessionMd({ id: A }), [`${A}/feedback.md`]: feedbackMd(A) });
    await index.load();
    expect(readText).toHaveBeenCalledTimes(2);
    await index.load();
    expect(readText).toHaveBeenCalledTimes(2);
    const file = join(libraryDir, 'sessions', A, 'session.md');
    await utimes(file, new Date(), new Date(Date.now() + 5000));
    await index.load();
    expect(readText).toHaveBeenCalledTimes(4);
  });

  it('is empty without a library folder or a sessions folder', async () => {
    expect(await createSessionIndex({ libraryDir: () => undefined }).load()).toEqual([]);
    const { index } = await setup({});
    expect(await index.load()).toEqual([]);
  });
});

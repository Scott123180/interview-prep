import { readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../../test-helpers.ts';
import { openWorkspace, withWorkspace } from './workspace.ts';

const tempDir = useTempDir();

async function exists(path: string): Promise<boolean> {
  return stat(path).then(() => true, () => false);
}

describe('workspaces', () => {
  it('gives each request a fresh, empty, private folder', async () => {
    const root = await tempDir();
    const { dir, remove } = await openWorkspace(root);
    expect(await readdir(dir)).toEqual([]);
    expect((await stat(dir)).mode & 0o777).toBe(0o700);
    const other = await openWorkspace(root);
    expect(other.dir).not.toBe(dir);
    await Promise.all([remove(), other.remove()]);
  });

  it('removes the folder and what was written in it after the request', async () => {
    const root = await tempDir();
    let seen = '';
    const result = await withWorkspace(async (dir) => {
      seen = dir;
      await writeFile(join(dir, 'left-behind.txt'), 'x');
      return 42;
    }, root);
    expect(result).toBe(42);
    expect(await exists(seen)).toBe(false);
  });

  it('removes the folder when the request throws', async () => {
    const root = await tempDir();
    let seen = '';
    await expect(
      withWorkspace(async (dir) => {
        seen = dir;
        throw new Error('boom');
      }, root),
    ).rejects.toThrow('boom');
    expect(await exists(seen)).toBe(false);
  });
});

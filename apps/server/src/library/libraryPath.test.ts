import { chmod, mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { checkLibraryPath, ensureLibraryFolder, folderExists, resolveLibraryPath } from './libraryPath.ts';

const tempDir = useTempDir();

describe('resolveLibraryPath', () => {
  it('expands ~ and ~/ to the home folder', () => {
    expect(resolveLibraryPath('~', '/home/me')).toBe('/home/me');
    expect(resolveLibraryPath('~/InterviewPrep', '/home/me')).toBe('/home/me/InterviewPrep');
  });

  it('normalizes absolute paths', () => {
    expect(resolveLibraryPath('/data/../srv/prep/', '/home/me')).toBe('/srv/prep');
  });
});

describe('checkLibraryPath', () => {
  it('rejects an empty or blank path as required', () => {
    expect(checkLibraryPath('   ')?.code).toBe('required');
  });

  it('rejects a relative path', () => {
    expect(checkLibraryPath('relative/path')?.code).toBe('not_absolute');
  });

  it('rejects another user home shorthand', () => {
    expect(checkLibraryPath('~bob/prep')?.code).toBe('not_absolute');
  });

  it('accepts absolute and ~/ paths, ignoring surrounding spaces', () => {
    expect(checkLibraryPath(' /data/prep ')).toBeNull();
    expect(checkLibraryPath('~/prep')).toBeNull();
  });
});

describe('ensureLibraryFolder', () => {
  it('creates a missing folder and its parents', async () => {
    const target = join(await tempDir(), 'a', 'b', 'library');

    expect(await ensureLibraryFolder(target)).toBeNull();
    expect((await stat(target)).isDirectory()).toBe(true);
  });

  it('accepts an existing writable folder', async () => {
    expect(await ensureLibraryFolder(await tempDir())).toBeNull();
  });

  it('rejects a path that is a file', async () => {
    const file = join(await tempDir(), 'notes.txt');
    await writeFile(file, 'x');

    expect((await ensureLibraryFolder(file))?.code).toBe('not_a_directory');
  });

  it('reports not_writable when the folder cannot be created for lack of permission', async () => {
    const locked = join(await tempDir(), 'locked');
    await mkdir(locked, { mode: 0o500 });

    expect((await ensureLibraryFolder(join(locked, 'library')))?.code).toBe('not_writable');
    await chmod(locked, 0o700);
  });

  it('reports not_writable for an existing read-only folder', async () => {
    const locked = join(await tempDir(), 'readonly');
    await mkdir(locked, { mode: 0o500 });

    expect((await ensureLibraryFolder(locked))?.code).toBe('not_writable');
    await chmod(locked, 0o700);
  });
});

describe('folderExists', () => {
  it('is true for a folder and false for a missing path or a file', async () => {
    const dir = await tempDir();
    await writeFile(join(dir, 'f'), 'x');

    expect(await folderExists(dir)).toBe(true);
    expect(await folderExists(join(dir, 'missing'))).toBe(false);
    expect(await folderExists(join(dir, 'f'))).toBe(false);
  });
});

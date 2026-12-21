import { chmod, mkdir, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { BankError } from './errors.ts';
import { fileExists, insideLibrary, removeFile, writableLibrary, writeFileAtomic } from './libraryFs.ts';

const tempDir = useTempDir();

async function expectBankError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(BankError);
  expect((error as BankError).code).toBe(code);
}

describe('writableLibrary', () => {
  it('returns the library folder', async () => {
    const dir = await tempDir();

    expect(await writableLibrary({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'lib') })).toBe(join(dir, 'lib'));
  });

  it('refuses when there is no library folder', async () => {
    await expectBankError(writableLibrary({ builtInDir: '/x' }), 'no_library');
  });

  it('refuses a library folder that is, or is inside, the built-in content folder', async () => {
    const dir = await tempDir();
    const builtInDir = join(dir, 'content');
    await mkdir(builtInDir);

    await expectBankError(writableLibrary({ builtInDir, libraryDir: builtInDir }), 'read_only');
    await expectBankError(writableLibrary({ builtInDir, libraryDir: join(builtInDir, 'mine') }), 'read_only');
  });

  it('refuses a library folder that links to the built-in content folder', async () => {
    const dir = await tempDir();
    await mkdir(join(dir, 'content'));
    await symlink(join(dir, 'content'), join(dir, 'link'));

    await expectBankError(writableLibrary({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'link') }), 'read_only');
  });
});

describe('insideLibrary', () => {
  it('resolves a relative path inside the library', () => {
    expect(insideLibrary('/lib', 'questions/a/b/c.md')).toBe('/lib/questions/a/b/c.md');
  });

  it('refuses a path that leaves the library', () => {
    expect(() => insideLibrary('/lib', '../etc/passwd')).toThrow(BankError);
  });
});

describe('writeFileAtomic', () => {
  it('creates missing folders and leaves no temporary file', async () => {
    const dir = await tempDir();
    const file = join(dir, 'questions', 'a', 'b', 'q.md');

    await writeFileAtomic(file, 'hello\n');

    expect(await readFile(file, 'utf8')).toBe('hello\n');
    expect(await readdir(join(dir, 'questions', 'a', 'b'))).toEqual(['q.md']);
  });

  it('replaces an existing file', async () => {
    const file = join(await tempDir(), 'q.md');
    await writeFile(file, 'old');

    await writeFileAtomic(file, 'new');

    expect(await readFile(file, 'utf8')).toBe('new');
  });

  it('reports a folder that cannot be written as not_writable, naming it', async () => {
    const dir = await tempDir();
    await chmod(dir, 0o500);
    try {
      const error = await writeFileAtomic(join(dir, 'q.md'), 'x').catch((e: unknown) => e);
      expect(error).toMatchObject({ code: 'not_writable', status: 422 });
      expect((error as Error).message).toContain(dir);
    } finally {
      await chmod(dir, 0o700);
    }
  });
});

describe('fileExists and removeFile', () => {
  it('tells whether a file exists and removes it', async () => {
    const file = join(await tempDir(), 'q.md');
    await writeFile(file, 'x');
    expect(await fileExists(file)).toBe(true);

    await removeFile(file);

    expect(await fileExists(file)).toBe(false);
  });
});

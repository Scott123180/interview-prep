import { randomBytes } from 'node:crypto';
import { mkdir, realpath, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import type { ContentRoots } from '../content/index.ts';
import { BankError } from './errors.ts';

const NOT_WRITABLE = new Set(['EACCES', 'EPERM', 'EROFS']);

const isInside = (parent: string, child: string) => {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

/** The real path of a folder, or the path itself while it does not exist yet. */
const real = (path: string) => realpath(path).catch(() => path);

/** The library folder, provided writing there can never change built-in content (FR-015, SC-004). */
export async function writableLibrary(roots: ContentRoots): Promise<string> {
  const { libraryDir, builtInDir } = roots;
  if (libraryDir === undefined) throw new BankError('no_library', 'Choose a library folder in Settings before saving.', 409);
  if (isInside(await real(builtInDir), await real(libraryDir))) {
    throw new BankError('read_only', `Your library folder ${libraryDir} is inside the app's built-in content. Choose another folder in Settings.`, 409);
  }
  return libraryDir;
}

/** `rel` resolved inside the library folder; anything that would leave it is refused. */
export function insideLibrary(libraryDir: string, rel: string): string {
  const file = resolve(libraryDir, rel);
  if (!isInside(libraryDir, file) || file === resolve(libraryDir)) throw new BankError('write_failed', `Refusing to write outside the library: ${rel}`, 500);
  return file;
}

/** Run `task`s one at a time, in call order, so a read-change-write never overlaps another. */
export function serialized(): <T>(task: () => Promise<T>) => Promise<T> {
  let queue: Promise<unknown> = Promise.resolve();
  return (task) => {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
  };
}

export async function fileExists(file: string): Promise<boolean> {
  return (await stat(file).catch(() => undefined)) !== undefined;
}

function writeFailure(error: unknown, folder: string): BankError {
  const code = (error as NodeJS.ErrnoException).code ?? '';
  if (NOT_WRITABLE.has(code)) return new BankError('not_writable', `The folder ${folder} cannot be written (${code}). Check its permissions.`, 422);
  return new BankError('write_failed', `Saving to ${folder} failed: ${(error as Error).message}`, 500);
}

/** Write via a hidden temporary file and a rename, so a half-written file is never loaded (research R5). */
export async function writeFileAtomic(file: string, text: string | Uint8Array): Promise<void> {
  const folder = dirname(file);
  const temp = join(folder, `.${basename(file)}.${randomBytes(4).toString('hex')}.tmp`);
  try {
    await mkdir(folder, { recursive: true });
    await writeFile(temp, text, 'utf8');
    await rename(temp, file);
  } catch (error) {
    await rm(temp, { force: true }).catch(() => undefined);
    throw writeFailure(error, folder);
  }
}

export async function removeFile(file: string): Promise<void> {
  try {
    await unlink(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw writeFailure(error, dirname(file));
  }
}

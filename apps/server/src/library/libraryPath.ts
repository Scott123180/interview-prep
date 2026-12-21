import { constants } from 'node:fs';
import { access, mkdir, stat } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import type { ApiErrorCode } from '@interview-prep/shared';

/** Validation order and messages: specs/001-app-shell/data-model.md, "Validation of a new library path". */
export interface LibraryPathError {
  code: Extract<ApiErrorCode, 'required' | 'not_absolute' | 'not_a_directory' | 'not_writable' | 'cannot_create'>;
  message: string;
}

export const DEFAULT_LIBRARY = '~/InterviewPrep';

const PERMISSION_CODES = new Set(['EACCES', 'EPERM', 'EROFS']);

function isHomeShorthand(path: string): boolean {
  return path === '~' || path.startsWith('~/');
}

/** Absolute, normalized path with `~` expanded. */
export function resolveLibraryPath(path: string, homeDir: string): string {
  const trimmed = path.trim();
  return isHomeShorthand(trimmed) ? resolve(join(homeDir, trimmed.slice(1))) : resolve(trimmed);
}

/** Checks that need no disk access. */
export function checkLibraryPath(path: string): LibraryPathError | null {
  const trimmed = path.trim();
  if (!trimmed) return { code: 'required', message: 'Enter a folder path.' };
  if (!isAbsolute(trimmed) && !isHomeShorthand(trimmed)) {
    return { code: 'not_absolute', message: 'Use a full path that starts with / or ~/.' };
  }
  return null;
}

async function statOrUndefined(path: string) {
  try {
    return await stat(path);
  } catch {
    return undefined;
  }
}

export async function folderExists(path: string): Promise<boolean> {
  return (await statOrUndefined(path))?.isDirectory() ?? false;
}

async function isWritable(path: string): Promise<boolean> {
  try {
    await access(path, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/** Create the folder (with parents) if needed and confirm it is a writable folder. */
export async function ensureLibraryFolder(path: string): Promise<LibraryPathError | null> {
  const existing = await statOrUndefined(path);
  if (existing && !existing.isDirectory()) return { code: 'not_a_directory', message: 'That path is a file, not a folder.' };
  if (!existing) {
    try {
      await mkdir(path, { recursive: true });
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException;
      if (code && PERMISSION_CODES.has(code)) return { code: 'not_writable', message: "The folder can't be created here: permission denied." };
      if (code === 'ENOTDIR' || code === 'EEXIST') return { code: 'not_a_directory', message: 'Part of that path is a file, not a folder.' };
      return { code: 'cannot_create', message: `The folder can't be created: ${message}` };
    }
  }
  return (await isWritable(path)) ? null : { code: 'not_writable', message: "The folder isn't writable." };
}

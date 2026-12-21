import type { LoadIssue, Origin } from '@interview-prep/shared';
import type { z } from 'zod';

/** The file an issue belongs to. */
export interface FileRef {
  /** Absolute path. */
  file: string;
  origin: Origin;
  /** Path relative to its root, `/`-separated. */
  path: string;
}

/** Field name for problems with the file as a whole (same convention as 001's ConfigError). */
export const WHOLE_FILE = '(file)';

export function fileIssue(ref: FileRef, field: string, message: string, severity: LoadIssue['severity'] = 'error'): LoadIssue {
  return { file: ref.file, origin: ref.origin, field, message, severity };
}

function valueAt(input: unknown, path: readonly PropertyKey[]): unknown {
  let value = input;
  for (const key of path) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<PropertyKey, unknown>)[key];
  }
  return value;
}

/** One LoadIssue per zod issue, with the field as a dotted path into the file. */
export function zodIssues(ref: FileRef, error: z.ZodError, input: unknown): LoadIssue[] {
  return error.issues.map((issue) => {
    const missing = issue.code === 'invalid_type' && issue.path.length > 0 && valueAt(input, issue.path) === undefined;
    const field = issue.path.length > 0 ? issue.path.map(String).join('.') : WHOLE_FILE;
    return fileIssue(ref, field, missing ? 'Required.' : issue.message);
  });
}

export function compareIssues(a: LoadIssue, b: LoadIssue): number {
  return a.file === b.file ? compareText(a.field, b.field) : compareText(a.file, b.file);
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

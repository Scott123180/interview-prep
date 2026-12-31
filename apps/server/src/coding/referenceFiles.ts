import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/**
 * The Python reference solutions of the built-in problems (034, D-533): one `<id>.py` per problem
 * beside the coding tests, never shown in the app. Used by the reference test, the bank quality
 * test and `npm run coding:verify`.
 */
export const REFERENCE_DIR = fileURLToPath(new URL('./reference/', import.meta.url));

export const referenceFile = (id: string) => `${REFERENCE_DIR}${id}.py`;

/** The problem ids that have a reference file. */
export async function referenceIds(): Promise<string[]> {
  const names = await readdir(REFERENCE_DIR).catch(() => [] as string[]);
  return names.filter((n) => n.endsWith('.py')).map((n) => n.slice(0, -3)).sort();
}

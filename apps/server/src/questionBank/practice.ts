import type { Dirent } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseFrontMatter } from '../content/index.ts';

/** The question ids one session file lists in its `questions` front matter; none when unreadable. */
async function sessionQuestions(file: string): Promise<string[]> {
  const parsed = parseFrontMatter(await readFile(file, 'utf8').catch(() => ''));
  const list = parsed.ok ? parsed.data.questions : undefined;
  return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [];
}

/**
 * Ids of questions named by any `sessions/<folder>/session.md` in the library (D-041). A missing
 * library or sessions folder means nothing has been practiced. M2 owns the session format.
 */
export async function practicedQuestionIds(libraryDir: string | undefined): Promise<Set<string>> {
  if (libraryDir === undefined) return new Set();
  const sessions = join(libraryDir, 'sessions');
  const folders: Dirent[] = await readdir(sessions, { withFileTypes: true }).catch(() => []);
  const lists = await Promise.all(folders.filter((f) => f.isDirectory() && !f.name.startsWith('.')).map((f) => sessionQuestions(join(sessions, f.name, 'session.md'))));
  return new Set(lists.flat());
}

import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import { type ConversationRead, type ConversationRecord, readConversationText, renderConversation } from './conversationFile.ts';

/** Conversation files under `<library>/coach/` (contracts/files.md): list, read, write atomically, delete. */

export const COACH_FOLDER = 'coach';
const ID = /^[a-z0-9][a-z0-9-]*$/;

export interface StoredConversation {
  id: string;
  file: string;
  read: ConversationRead;
}

export function createStore(content: Pick<ContentLibrary, 'roots'>) {
  const folder = () => {
    const library = content.roots().libraryDir;
    return library === undefined ? undefined : join(library, COACH_FOLDER);
  };

  function fileOf(id: string): string {
    const dir = folder();
    if (dir === undefined) throw new BankError('no_library', 'Choose a library folder in Settings first.', 409);
    if (!ID.test(id)) throw new BankError('not_found', `There is no conversation "${id}".`, 404);
    return join(dir, `${id}.md`);
  }

  async function list(): Promise<StoredConversation[]> {
    const dir = folder();
    if (dir === undefined) return [];
    const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.md') && !n.startsWith('.'));
    const listed = await Promise.all(names.map(async (name): Promise<StoredConversation | null> => {
      const file = join(dir, name);
      // A name the API cannot address (spaces, capitals) is listed with the problem, not as a link that 404s.
      if (!ID.test(name.slice(0, -3))) return { id: name.slice(0, -3), file, read: { ok: false, issue: { file, field: '(file name)', message: 'Rename the file with lowercase letters, digits and hyphens only, like 2026-12-22-ask-my-question.md.' } } };
      const text = await readFile(file, 'utf8').catch((error: unknown) => error as NodeJS.ErrnoException);
      // Deleted since readdir: no longer listed. Unreadable (a folder, no permission): listed with the problem.
      if (typeof text === 'string') return { id: name.slice(0, -3), file, read: readConversationText(text, file) };
      if (text.code === 'ENOENT') return null;
      return { id: name.slice(0, -3), file, read: { ok: false, issue: { file, field: '(file)', message: `The file cannot be read: ${text.message}` } } };
    }));
    return listed.filter((c) => c !== null);
  }

  /** One conversation; 404 when missing, 422 `invalid_file` naming the problem. */
  async function read(id: string): Promise<{ file: string; record: ConversationRecord }> {
    const file = fileOf(id);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) throw new BankError('not_found', `There is no conversation "${id}".`, 404);
    const parsed = readConversationText(text, file);
    if (!parsed.ok) throw new BankError('invalid_file', `${parsed.issue.file}: ${parsed.issue.field}: ${parsed.issue.message}`, 422);
    return { file, record: parsed.record };
  }

  async function write(id: string, record: ConversationRecord): Promise<string> {
    await writableLibrary(content.roots() as ReturnType<ContentLibrary['roots']>);
    const file = fileOf(id);
    await writeFileAtomic(file, renderConversation(record));
    return file;
  }

  async function remove(id: string): Promise<void> {
    const file = fileOf(id);
    if ((await readFile(file, 'utf8').catch(() => undefined)) === undefined) throw new BankError('not_found', `There is no conversation "${id}".`, 404);
    await rm(file, { force: true });
  }

  const taken = async () => new Set((await list()).map((c) => c.id));

  return { folder, list, read, write, remove, taken, fileOf };
}

export type Store = ReturnType<typeof createStore>;

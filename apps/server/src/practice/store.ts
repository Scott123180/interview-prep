import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import { serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import { readSessionText, type SessionIssue, type SessionRecord } from './sessionFile.ts';

const SESSION_FILE = 'session.md';
const SCRATCHPAD_FILE = 'scratchpad.md';

const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export type StoredSession =
  | { ok: true; file: string; record: SessionRecord; scratchpad: string }
  | { ok: false; issue: SessionIssue }
  | { ok: false; missing: true };

/** Session folders in the library: `sessions/<date>-<type>-<persona>[-n]/` (FR-026, FR-028). */
export function createSessionStore(content: ContentLibrary) {
  const queue = serialized();
  const sessionsDir = async () => join(await writableLibrary(content.roots()), 'sessions');
  const folder = async (id: string) => join(await sessionsDir(), id);

  /** Reserve a new folder (created at once, so two sessions never share one). */
  async function allocate(started: Date, type: string, persona: string): Promise<{ id: string; file: string }> {
    const root = await sessionsDir();
    await mkdir(root, { recursive: true });
    const base = `${localDate(started)}-${type}-${persona}`;
    for (let n = 1; ; n += 1) {
      const id = n === 1 ? base : `${base}-${n}`;
      try {
        await mkdir(join(root, id));
        return { id, file: join(root, id, SESSION_FILE) };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
    }
  }

  async function read(id: string): Promise<StoredSession> {
    const libraryDir = content.roots().libraryDir;
    if (!ENTITY_ID_PATTERN.test(id) || libraryDir === undefined) return { ok: false, missing: true };
    const file = join(libraryDir, 'sessions', id, SESSION_FILE);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) return { ok: false, missing: true };
    const parsed = readSessionText(text, file);
    if (!parsed.ok) return parsed;
    const scratchpad = await readFile(join(libraryDir, 'sessions', id, SCRATCHPAD_FILE), 'utf8').catch(() => '');
    return { ok: true, file, record: parsed.record, scratchpad };
  }

  return {
    allocate,
    read,
    write: (id: string, text: string) => queue(async () => writeFileAtomic(join(await folder(id), SESSION_FILE), text)),
    writeScratchpad: (id: string, text: string) => queue(async () => writeFileAtomic(join(await folder(id), SCRATCHPAD_FILE), text)),
    /** An answer's audio at `<session>/<relative>` (016, only when keep audio is on). */
    writeAudio: (id: string, relative: string, bytes: Uint8Array) => queue(async () => writeFileAtomic(join(await folder(id), relative), bytes)),
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;

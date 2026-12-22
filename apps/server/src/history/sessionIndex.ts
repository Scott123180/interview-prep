import type { Dirent, Stats } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN } from '@interview-prep/shared';
import { FEEDBACK_FILE, type FeedbackRead, readFeedbackText } from '../feedback/index.ts';
import { readSessionText, type SessionIssue, type SessionRecord } from '../practice/index.ts';
import { foldText } from './fold.ts';

const SESSION_FILE = 'session.md';

export type SessionRead = { ok: true; record: SessionRecord } | { ok: false; issue: SessionIssue };

/** One session folder as the record sees it (data-model.md IndexedSession). */
export interface IndexedSession {
  id: string;
  folder: string;
  read: SessionRead;
  report: FeedbackRead | undefined;
  /** Question titles, then each transcript entry, one per line. */
  text: string;
  /** `text` folded for search (same length). */
  folded: string;
}

export type ValidSession = IndexedSession & { read: { ok: true } };
export const isValid = (s: IndexedSession): s is ValidSession => s.read.ok;

export interface SessionIndexOptions {
  /** The current library folder (it can change in Settings). */
  libraryDir: () => string | undefined;
  /** Injected so tests can count reads. */
  readText?: (file: string) => Promise<string>;
}

interface Cached {
  key: string;
  session: IndexedSession;
}

const statKey = (s: Stats | undefined) => (s ? `${s.mtimeMs}:${s.ctimeMs}:${s.size}` : '-');
const statOf = (file: string) => stat(file).catch(() => undefined);
const isSessionFolder = (d: Dirent) => d.isDirectory() && ENTITY_ID_PATTERN.test(d.name);

function searchText(read: SessionRead): string {
  if (!read.ok) return '';
  return [...read.record.titles, ...read.record.entries.map((e) => e.text)].join('\n');
}

/**
 * The session record (research R1): every `load()` lists `sessions/` and checks each folder's
 * `session.md` and `feedback.md` stats; only folders whose files changed are read again.
 */
export function createSessionIndex(options: SessionIndexOptions) {
  const readText = options.readText ?? ((file: string) => readFile(file, 'utf8'));
  const cache = new Map<string, Cached>();
  const readOrGone = (file: string) => readText(file).catch(() => undefined);

  async function parse(id: string, folder: string, hasReport: boolean): Promise<IndexedSession | undefined> {
    const file = join(folder, SESSION_FILE);
    const [text, reportText] = await Promise.all([readOrGone(file), hasReport ? readOrGone(join(folder, FEEDBACK_FILE)) : undefined]);
    if (text === undefined) return undefined;
    const read = readSessionText(text, file);
    const report = reportText === undefined ? undefined : readFeedbackText(reportText, join(folder, FEEDBACK_FILE));
    const body = searchText(read);
    return { id, folder, read, report, text: body, folded: foldText(body) };
  }

  async function loadFolder(root: string, id: string): Promise<IndexedSession | undefined> {
    const folder = join(root, id);
    const [sessionStat, reportStat] = await Promise.all([statOf(join(folder, SESSION_FILE)), statOf(join(folder, FEEDBACK_FILE))]);
    if (!sessionStat) return undefined;
    const key = `${statKey(sessionStat)}|${statKey(reportStat)}`;
    const cached = cache.get(folder);
    if (cached?.key === key) return cached.session;
    const session = await parse(id, folder, reportStat !== undefined);
    if (session) cache.set(folder, { key, session });
    return session;
  }

  async function load(): Promise<IndexedSession[]> {
    const libraryDir = options.libraryDir();
    if (libraryDir === undefined) return [];
    const root = join(libraryDir, 'sessions');
    const folders = (await readdir(root, { withFileTypes: true }).catch(() => [] as Dirent[])).filter(isSessionFolder);
    const loaded = await Promise.all(folders.map((f) => loadFolder(root, f.name)));
    const present = new Set(folders.map((f) => join(root, f.name)));
    for (const folder of cache.keys()) if (!present.has(folder)) cache.delete(folder);
    return loaded.filter((s): s is IndexedSession => s !== undefined);
  }

  return { load };
}

export type SessionIndex = ReturnType<typeof createSessionIndex>;

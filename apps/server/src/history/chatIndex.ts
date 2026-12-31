import type { Stats } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { COACH_FOLDER, type ConversationRecord, readConversationText } from '../coach/index.ts';
import { chatSearchText } from './chats.ts';
import { foldText } from './fold.ts';

/** One readable coach conversation as History indexes it (data-model.md Chat index entry). */
export interface IndexedChat {
  id: string;
  file: string;
  record: ConversationRecord;
  /** Title, then each message, one per line. */
  text: string;
  /** `text` folded for search (same length). */
  folded: string;
}

export interface ChatIndexOptions {
  libraryDir: () => string | undefined;
  /** Injected so tests can count reads. */
  readText?: (file: string) => Promise<string>;
}

/** The names the coach API can address (015 store); others are reported on the Coach screen, not here. */
const CHAT_FILE = /^[a-z0-9][a-z0-9-]*\.md$/;
const statKey = (s: Stats) => `${s.mtimeMs}:${s.ctimeMs}:${s.size}`;

/**
 * Coach conversations for History (030, research R1): every `load()` lists `coach/` and checks each
 * file's stats; only changed files are read and folded again. Unreadable files are left out (FR-004).
 */
export function createChatIndex(options: ChatIndexOptions) {
  const readText = options.readText ?? ((file: string) => readFile(file, 'utf8'));
  const cache = new Map<string, { key: string; chat: IndexedChat | null }>();

  async function parse(id: string, file: string): Promise<IndexedChat | null> {
    const text = await readText(file).catch(() => undefined);
    if (text === undefined) return null;
    const read = readConversationText(text, file);
    if (!read.ok) return null;
    const body = chatSearchText(read.record);
    return { id, file, record: read.record, text: body, folded: foldText(body) };
  }

  async function loadFile(dir: string, name: string): Promise<IndexedChat | null> {
    const file = join(dir, name);
    const stats = await stat(file).catch(() => undefined);
    if (!stats?.isFile()) return null;
    const key = statKey(stats);
    const cached = cache.get(file);
    if (cached?.key === key) return cached.chat;
    const chat = await parse(name.slice(0, -3), file);
    cache.set(file, { key, chat });
    return chat;
  }

  async function load(): Promise<IndexedChat[]> {
    const libraryDir = options.libraryDir();
    if (libraryDir === undefined) return [];
    const dir = join(libraryDir, COACH_FOLDER);
    const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => CHAT_FILE.test(n));
    const loaded = await Promise.all(names.map((n) => loadFile(dir, n)));
    const present = new Set(names.map((n) => join(dir, n)));
    for (const file of cache.keys()) if (!present.has(file)) cache.delete(file);
    return loaded.filter((c): c is IndexedChat => c !== null);
  }

  return { load };
}

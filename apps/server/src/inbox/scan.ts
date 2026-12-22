import type { Dirent, Stats } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { FileIssue, InboxItem, ItemSource } from '@interview-prep/shared';
import { writeFileAtomic } from '../questionBank/index.ts';
import { CHANGES_FILE } from './changeLog.ts';
import { textOfFile } from './fileText.ts';
import { type ItemRead, itemId, localDay, readItemText, renderItemFile } from './itemFile.ts';

export const DONE_FOLDER = 'done';
const WHOLE_FILE = '(file)';

export interface ScanResult {
  items: InboxItem[];
  issues: FileIssue[];
}

export interface ItemStoreOptions {
  now: () => number;
}

/** What one top-level file turned out to be, cached by its stats. */
type Seen = ItemRead | { ok: false; refused: string };

const statKey = (s: Stats) => `${s.mtimeMs}:${s.ctimeMs}:${s.size}`;
const isCandidate = (d: Dirent) => (d.isFile() || d.isSymbolicLink()) && !d.name.startsWith('.') && d.name !== CHANGES_FILE;
const stemOf = (name: string) => name.slice(0, name.length - extname(name).length);

/** A free name in `folder`: `name`, else `name-2.ext`, `name-3.ext`… */
async function freeName(folder: string, name: string): Promise<string> {
  const ext = extname(name);
  let candidate = name;
  for (let n = 2; await stat(join(folder, candidate)).then(() => true, () => false); n += 1) candidate = `${stemOf(name)}-${n}${ext}`;
  return candidate;
}

/** A new item from text, written as `inbox/<id>.md` with an id not taken in `dir` (D-137). */
export async function writeNewItem(dir: string, fields: { title: string; text: string; source: ItemSource; fileName: string | null }, now: number): Promise<InboxItem> {
  const taken = new Set((await readdir(dir).catch(() => [] as string[])).map(stemOf));
  const id = itemId(localDay(now), fields.title, (candidate) => taken.has(candidate));
  const item: InboxItem = { id, ...fields, received: new Date(now).toISOString(), status: 'new', role: null, roleQuote: null, extraction: null, suggestions: [], file: join(dir, `${id}.md`) };
  await writeFileAtomic(item.file, renderItemFile(item));
  return item;
}

/**
 * The items in `inbox/` (research R1): item files are parsed through a stat-keyed cache; any other
 * supported file is read into a new `watch` item and its original moved to `inbox/done/`.
 */
export function createItemStore(options: ItemStoreOptions) {
  const cache = new Map<string, { key: string; seen: Seen }>();

  async function adopt(dir: string, name: string): Promise<Seen> {
    const file = join(dir, name);
    const read = await textOfFile(name, new Uint8Array(await readFile(file)));
    if (!read.ok) return { ok: false, refused: read.message };
    const item = await writeNewItem(dir, { title: read.title, text: read.text, source: 'watch', fileName: name }, options.now());
    const done = join(dir, DONE_FOLDER);
    try {
      await mkdir(done, { recursive: true });
      await rename(file, join(done, await freeName(done, name)));
    } catch (error) {
      // The original stays in inbox/, so the item it would duplicate on the next pickup goes.
      await rm(item.file, { force: true });
      throw error;
    }
    return { ok: true, item };
  }

  async function look(dir: string, name: string): Promise<Seen | undefined> {
    const file = join(dir, name);
    const stats = await stat(file).catch(() => undefined);
    if (!stats?.isFile()) return undefined;
    const cached = cache.get(file);
    if (cached?.key === statKey(stats)) return cached.seen;
    const text = name.toLowerCase().endsWith('.md') ? await readFile(file, 'utf8') : undefined;
    const read = text === undefined ? undefined : readItemText(text, file, stemOf(name));
    if (read && !('notItem' in read)) return remember(file, statKey(stats), read);
    const adopted = await adopt(dir, name).catch((error: Error) => ({ ok: false as const, refused: `“${name}” could not be picked up: ${error.message}` }));
    return 'refused' in adopted ? remember(file, statKey(stats), adopted) : adopted;
  }

  function remember(file: string, key: string, seen: Seen): Seen {
    cache.set(file, { key, seen });
    return seen;
  }

  /** Files are looked at one at a time so two pickups never take the same item id. */
  async function scan(dir: string | undefined): Promise<ScanResult> {
    const result: ScanResult = { items: [], issues: [] };
    if (dir === undefined) return result;
    const entries = (await readdir(dir, { withFileTypes: true }).catch(() => [] as Dirent[])).filter(isCandidate);
    for (const entry of entries) {
      const seen = await look(dir, entry.name);
      if (seen?.ok) result.items.push(seen.item);
      else if (seen && 'issue' in seen) result.issues.push(seen.issue);
      else if (seen && 'refused' in seen) result.issues.push({ file: join(dir, entry.name), field: WHOLE_FILE, message: seen.refused });
    }
    const present = new Set(entries.map((e) => join(dir, e.name)));
    for (const file of cache.keys()) if (!present.has(file)) cache.delete(file);
    return result;
  }

  return { scan };
}

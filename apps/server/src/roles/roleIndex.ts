import type { Dirent, Stats } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN } from '@interview-prep/shared';
import { ROLE_FILE, type RoleRead, readRoleText } from './roleFile.ts';

/** One role folder as the index sees it. */
export interface IndexedRole {
  slug: string;
  folder: string;
  read: RoleRead;
}

export interface RoleIndexOptions {
  /** The current library folder (it can change in Settings). */
  libraryDir: () => string | undefined;
  /** Injected so tests can count reads. */
  readText?: (file: string) => Promise<string>;
}

const statKey = (s: Stats) => `${s.mtimeMs}:${s.ctimeMs}:${s.size}`;
const isRoleFolder = (d: Dirent) => d.isDirectory() && ENTITY_ID_PATTERN.test(d.name);

/** The roles folder of a library. */
export const rolesRoot = (libraryDir: string) => join(libraryDir, 'roles');

/**
 * The role index (research R1, D-125): every `load()` lists `roles/` and stats each `role.yaml`;
 * only files whose stats changed are read again, so hand edits show on the next request.
 */
export function createRoleIndex(options: RoleIndexOptions) {
  const readText = options.readText ?? ((file: string) => readFile(file, 'utf8'));
  const cache = new Map<string, { key: string; role: IndexedRole }>();

  async function loadFolder(root: string, slug: string): Promise<IndexedRole | undefined> {
    const folder = join(root, slug);
    const file = join(folder, ROLE_FILE);
    const stats = await stat(file).catch(() => undefined);
    if (!stats?.isFile()) return undefined;
    const key = statKey(stats);
    const cached = cache.get(folder);
    if (cached?.key === key) return cached.role;
    const text = await readText(file).catch(() => undefined);
    if (text === undefined) return undefined;
    const role = { slug, folder, read: readRoleText(text, file, slug) };
    cache.set(folder, { key, role });
    return role;
  }

  async function load(): Promise<IndexedRole[]> {
    const libraryDir = options.libraryDir();
    if (libraryDir === undefined) return [];
    const root = rolesRoot(libraryDir);
    const folders = (await readdir(root, { withFileTypes: true }).catch(() => [] as Dirent[])).filter(isRoleFolder);
    const loaded = await Promise.all(folders.map((f) => loadFolder(root, f.name)));
    const present = new Set(folders.map((f) => join(root, f.name)));
    for (const folder of cache.keys()) if (!present.has(folder)) cache.delete(folder);
    return loaded.filter((r): r is IndexedRole => r !== undefined).sort((a, b) => a.slug.localeCompare(b.slug));
  }

  return { load };
}

export type RoleIndex = ReturnType<typeof createRoleIndex>;

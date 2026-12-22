import type { Dirent, Stats } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN } from '@interview-prep/shared';
import { readStoryText, STORIES_FOLDER, type StoryRead } from './storyFile.ts';

/** One story file as the index sees it. */
export interface IndexedStory {
  slug: string;
  file: string;
  read: StoryRead;
}

export interface StoryIndexOptions {
  libraryDir: () => string | undefined;
  /** Injected so tests can count reads. */
  readText?: (file: string) => Promise<string>;
}

const statKey = (s: Stats) => `${s.mtimeMs}:${s.ctimeMs}:${s.size}`;
const slugOf = (d: Dirent) => (d.isFile() && d.name.endsWith('.md') ? d.name.slice(0, -3) : undefined);

/** The story index (research R1): each `load()` lists `stories/` and re-reads only files whose stats changed. */
export function createStoryIndex(options: StoryIndexOptions) {
  const readText = options.readText ?? ((file: string) => readFile(file, 'utf8'));
  const cache = new Map<string, { key: string; story: IndexedStory }>();

  async function loadFile(root: string, slug: string): Promise<IndexedStory | undefined> {
    const file = join(root, `${slug}.md`);
    const stats = await stat(file).catch(() => undefined);
    if (!stats?.isFile()) return undefined;
    const key = statKey(stats);
    const cached = cache.get(file);
    if (cached?.key === key) return cached.story;
    const text = await readText(file).catch(() => undefined);
    if (text === undefined) return undefined;
    const story = { slug, file, read: readStoryText(text, file, slug) };
    cache.set(file, { key, story });
    return story;
  }

  async function load(): Promise<IndexedStory[]> {
    const libraryDir = options.libraryDir();
    if (libraryDir === undefined) return [];
    const root = join(libraryDir, STORIES_FOLDER);
    const entries = await readdir(root, { withFileTypes: true }).catch(() => [] as Dirent[]);
    const slugs = entries.map(slugOf).filter((s): s is string => s !== undefined && ENTITY_ID_PATTERN.test(s));
    const loaded = await Promise.all(slugs.map((s) => loadFile(root, s)));
    const present = new Set(slugs.map((s) => join(root, `${s}.md`)));
    for (const file of cache.keys()) if (!present.has(file)) cache.delete(file);
    return loaded.filter((s): s is IndexedStory => s !== undefined).sort((a, b) => a.slug.localeCompare(b.slug));
  }

  return { load };
}

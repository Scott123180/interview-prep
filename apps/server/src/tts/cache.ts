import { createHash } from 'node:crypto';
import { readdir, readFile, rm, stat, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { writeFileAtomic } from '../questionBank/index.ts';

/** Synthesized audio, outside the library, named by voice, speed and text (D-268). Safe to delete. */

type Env = Readonly<Record<string, string | undefined>>;

const MAX_BYTES = 100 * 1024 * 1024;
const KEEP_BYTES = 80 * 1024 * 1024;

export const speechCacheDir = (env: Env, homeDir: string) => join(env.XDG_CACHE_HOME || join(homeDir, '.cache'), 'interview-prep', 'tts');

export interface SpeechCache {
  key(voice: string, speed: number, text: string): string;
  get(key: string): Promise<Uint8Array | undefined>;
  put(key: string, bytes: Uint8Array): Promise<void>;
}

async function prune(dir: string, maxBytes: number, keepBytes: number): Promise<void> {
  const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.wav'));
  const files = await Promise.all(names.map(async (name) => ({ name, ...(await stat(join(dir, name)).then((s) => ({ size: s.size, at: s.mtimeMs }), () => ({ size: 0, at: 0 })))})));
  let total = files.reduce((sum, f) => sum + f.size, 0);
  if (total <= maxBytes) return;
  for (const file of files.sort((a, b) => a.at - b.at)) {
    if (total <= keepBytes) break;
    await rm(join(dir, file.name), { force: true });
    total -= file.size;
  }
}

export function createSpeechCache(dir: string, limits: { maxBytes?: number; keepBytes?: number } = {}): SpeechCache {
  const file = (key: string) => join(dir, `${key}.wav`);
  return {
    key: (voice, speed, text) => createHash('sha256').update(JSON.stringify([voice, speed, text])).digest('hex'),
    async get(key) {
      const bytes = await readFile(file(key)).catch(() => undefined);
      if (!bytes) return undefined;
      const now = new Date();
      await utimes(file(key), now, now).catch(() => undefined);
      return new Uint8Array(bytes);
    },
    async put(key, bytes) {
      await writeFileAtomic(file(key), bytes);
      await prune(dir, limits.maxBytes ?? MAX_BYTES, limits.keepBytes ?? KEEP_BYTES);
    },
  };
}

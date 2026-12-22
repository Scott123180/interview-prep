import { readdir, stat, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createSpeechCache, speechCacheDir } from './cache.ts';

const tempDir = useTempDir();

describe('speech cache', () => {
  it('lives outside the library, in the user cache folder', () => {
    expect(speechCacheDir({}, '/home/me')).toBe('/home/me/.cache/interview-prep/tts');
    expect(speechCacheDir({ XDG_CACHE_HOME: '/tmp/c' }, '/home/me')).toBe('/tmp/c/interview-prep/tts');
  });

  it('keys by voice, speed and text', () => {
    const cache = createSpeechCache('/x');
    expect(cache.key('a', 1, 'Hi.')).toBe(cache.key('a', 1, 'Hi.'));
    expect(new Set([cache.key('a', 1, 'Hi.'), cache.key('b', 1, 'Hi.'), cache.key('a', 1.1, 'Hi.'), cache.key('a', 1, 'Hi!')]).size).toBe(4);
  });

  it('returns what was put and nothing for an unknown key', async () => {
    const cache = createSpeechCache(await tempDir());
    const key = cache.key('a', 1, 'Hi.');
    expect(await cache.get(key)).toBeUndefined();
    await cache.put(key, new Uint8Array([1, 2, 3]));
    expect(await cache.get(key)).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('removes the oldest files once the folder passes its cap', async () => {
    const dir = await tempDir();
    const cache = createSpeechCache(dir, { maxBytes: 25, keepBytes: 15 });
    for (const [name, age] of [['old', 300], ['mid', 200]] as const) {
      await writeFile(join(dir, `${name}.wav`), new Uint8Array(10));
      await utimes(join(dir, `${name}.wav`), new Date(Date.now() - age * 1000), new Date(Date.now() - age * 1000));
    }
    await cache.put('new', new Uint8Array(10));
    expect((await readdir(dir)).sort()).toEqual(['new.wav']);
    expect((await stat(join(dir, 'new.wav'))).size).toBe(10);
  });
});

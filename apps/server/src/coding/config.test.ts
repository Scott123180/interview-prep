import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LANGUAGES } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { CODING_CONFIG_FILE, CODING_IMAGES_FILE, LANGUAGE_IMAGE, loadCodingConfig, loadCodingImages, runLimits } from './config.ts';

const tempDir = useTempDir();
const DIGEST = `sha256:${'a'.repeat(64)}`;

describe('loadCodingConfig', () => {
  it('reads the shipped config/coding.yaml: 60 s silence nudge, 5 s run, 20 s compile, container limits', async () => {
    const config = await loadCodingConfig(CODING_CONFIG_FILE);
    expect(config.silence_nudge_seconds).toBe(60);
    expect(runLimits(config)).toEqual({ timeoutMs: 5000, compileTimeoutMs: 20_000, memoryMb: 256, outputBytes: 64 * 1024, processes: 128, cpus: 1, scratchMb: 128 });
    expect(config.runtime).toBe('auto');
  });

  it('uses the defaults when the file is missing', async () => {
    expect((await loadCodingConfig(join(await tempDir(), 'none.yaml'))).timeout_seconds).toBe(5);
  });

  it('names the file and field of an invalid value', async () => {
    const file = join(await tempDir(), 'coding.yaml');
    await writeFile(file, 'silence_nudge_seconds: 2\n');
    await expect(loadCodingConfig(file)).rejects.toThrow(`${file}: silence_nudge_seconds:`);
  });
});

/** A coding-images.yaml with every image, the given entries replacing the defaults. */
async function imagesFile(entries: Record<string, string> = {}): Promise<string> {
  const dir = await tempDir();
  await mkdir(join(dir, 'coding-images'));
  await writeFile(join(dir, 'coding-images', 'go.Containerfile'), `FROM docker.io/library/golang@${DIGEST}\nCOPY warm.go /w/main.go\n`);
  await writeFile(join(dir, 'coding-images', 'warm.go'), 'package main\n');
  const ids = [...new Set(Object.values(LANGUAGE_IMAGE))];
  const lines = ids.map((id) => entries[id] ?? `  ${id}: { label: ${id}, size_mb: 10, pull: docker.io/library/${id}@${DIGEST} }`);
  const file = join(dir, 'coding-images.yaml');
  await writeFile(file, `images:\n${lines.join('\n')}\n`);
  return file;
}

describe('loadCodingImages', () => {
  it('reads the shipped images: every language has a pinned image', async () => {
    const images = await loadCodingImages(CODING_IMAGES_FILE);
    for (const language of LANGUAGES) expect(images.find((i) => i.id === LANGUAGE_IMAGE[language])?.languages).toContain(language);
    for (const image of images) expect(image.source.kind === 'pull' ? image.source.ref : image.source.base).toMatch(/@sha256:[0-9a-f]{64}$/);
  });

  it('tags a built image by the hash of its Containerfile and the files it copies', async () => {
    const file = await imagesFile({ go: '  go: { label: Go, size_mb: 263, build: go.Containerfile }' });
    const go = (await loadCodingImages(file)).find((i) => i.id === 'go')!;
    expect(go.source).toMatchObject({ kind: 'build', tag: expect.stringMatching(/^localhost\/interview-prep-go:[0-9a-f]{12}$/), base: `docker.io/library/golang@${DIGEST}` });
    expect(go).toMatchObject({ label: 'Go', sizeMb: 263, languages: ['go'] });
  });

  it('refuses a pull reference without a digest and a build file whose FROM is not pinned', async () => {
    const tag = await imagesFile({ python: '  python: { label: P, size_mb: 1, pull: docker.io/library/python:3.13 }' });
    await expect(loadCodingImages(tag)).rejects.toThrow(/images\.python\.pull: .*@sha256/);
    const file = await imagesFile({ go: '  go: { label: Go, size_mb: 1, build: go.Containerfile }' });
    await writeFile(join(file, '..', 'coding-images', 'go.Containerfile'), 'FROM golang:1.25-alpine\n');
    await expect(loadCodingImages(file)).rejects.toThrow(/images\.go\.build: .*FROM/);
  });

  it('names a language without an image', async () => {
    const file = await imagesFile({ ruby: '' });
    await expect(loadCodingImages(file)).rejects.toThrow(/images\.ruby: .*Ruby/);
  });
});

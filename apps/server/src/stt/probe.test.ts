import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { downloadedBytes, findUv, hubCacheDir, isInstalled, isModelCached, setupCommand } from './probe.ts';

const tempDir = useTempDir();

async function touch(file: string, mode = 0o644) {
  await mkdir(join(file, '..'), { recursive: true });
  await writeFile(file, '');
  await chmod(file, mode);
}

describe('isInstalled', () => {
  it('needs the venv python and the faster_whisper package', async () => {
    const dir = await tempDir();
    expect(await isInstalled(dir)).toBe(false);
    await touch(join(dir, '.venv/bin/python'), 0o755);
    expect(await isInstalled(dir)).toBe(false); // a pytest-only venv (test:all) does not count
    await mkdir(join(dir, '.venv/lib/python3.12/site-packages/faster_whisper'), { recursive: true });
    expect(await isInstalled(dir)).toBe(true);
  });
});

describe('findUv', () => {
  it('finds uv on PATH, then in ~/.local/bin', async () => {
    const home = await tempDir();
    expect(await findUv({ PATH: '' }, home)).toBeUndefined();
    await touch(join(home, '.local/bin/uv'), 0o755);
    expect(await findUv({ PATH: '' }, home)).toBe(join(home, '.local/bin/uv'));
    const bin = join(home, 'bin');
    await touch(join(bin, 'uv'), 0o755);
    expect(await findUv({ PATH: bin }, home)).toBe(join(bin, 'uv'));
  });
});

describe('setupCommand', () => {
  it('gives the sync command, with the CUDA extra on an NVIDIA computer', () => {
    expect(setupCommand('/repo/sidecars/stt', { uv: true, nvidia: true })).toBe('uv sync --project /repo/sidecars/stt --extra cuda');
    expect(setupCommand('/repo/sidecars/stt', { uv: true, nvidia: false })).toBe('uv sync --project /repo/sidecars/stt');
  });

  it('starts with the uv installer when uv is missing', () => {
    expect(setupCommand('/r', { uv: false, nvidia: false })).toBe('curl -LsSf https://astral.sh/uv/install.sh | sh && uv sync --project /r');
  });
});

describe('model cache', () => {
  it('resolves the hub cache folder from the environment', () => {
    expect(hubCacheDir({ HF_HUB_CACHE: '/a' }, '/home/me')).toBe('/a');
    expect(hubCacheDir({ HF_HOME: '/b' }, '/home/me')).toBe('/b/hub');
    expect(hubCacheDir({ XDG_CACHE_HOME: '/c' }, '/home/me')).toBe('/c/huggingface/hub');
    expect(hubCacheDir({}, '/home/me')).toBe('/home/me/.cache/huggingface/hub');
  });

  it('finds a model when a snapshot holds model.bin', async () => {
    const cache = await tempDir();
    const env = { HF_HUB_CACHE: cache };
    expect(await isModelCached('small', env, '/nowhere')).toBe(false);
    await mkdir(join(cache, 'models--Systran--faster-whisper-small/snapshots/abc'), { recursive: true });
    expect(await isModelCached('small', env, '/nowhere')).toBe(false);
    await touch(join(cache, 'models--Systran--faster-whisper-small/snapshots/abc/model.bin'));
    expect(await isModelCached('small', env, '/nowhere')).toBe(true);
    expect(await isModelCached('base', env, '/nowhere')).toBe(false);
  });
});

describe('downloadedBytes (025)', () => {
  it('sums the files arriving in the model folder, half-downloaded ones included, skipping snapshot links', async () => {
    const cache = await tempDir();
    const env = { HF_HUB_CACHE: cache };
    expect(await downloadedBytes('small', env, '/nowhere')).toBe(0);
    const model = join(cache, 'models--Systran--faster-whisper-small');
    await mkdir(join(model, 'blobs'), { recursive: true });
    await writeFile(join(model, 'blobs', 'aaa'), Buffer.alloc(1000));
    await writeFile(join(model, 'blobs', 'bbb.incomplete'), Buffer.alloc(500));
    await mkdir(join(model, 'snapshots', 'abc'), { recursive: true });
    await symlink(join(model, 'blobs', 'aaa'), join(model, 'snapshots', 'abc', 'model.bin'));
    expect(await downloadedBytes('small', env, '/nowhere')).toBe(1500);
    expect(await downloadedBytes('base', env, '/nowhere')).toBe(0);
  });
});

import { DEFAULT_CODING_CONFIG } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import type { ImageSpec } from './config.ts';
import type { Exec, ExecResult } from './exec.ts';
import { createCodingService, deadContainers } from './service.ts';

const PODMAN_INFO = JSON.stringify({ version: { Version: '5.7.0' }, host: { security: { rootless: true }, cgroupControllers: ['memory', 'pids'] } });
const IMAGES: ImageSpec[] = ['python', 'node', 'java', 'cpp', 'go', 'ruby'].map((id) => ({ id, label: id.toUpperCase(), sizeMb: 10, languages: [], source: { kind: 'pull', ref: `${id}@sha256:1` } }));
const OK: ExecResult = { code: 0, stdout: '', stderr: '' };

function fakeExec(have: Set<string>, ps = ''): Exec & { calls: string[] } {
  const calls: string[] = [];
  const exec = (async (bin: string, args: readonly string[]) => {
    calls.push(`${bin} ${args.join(' ')}`);
    if (args[0] === 'info') return bin === 'podman' ? { ...OK, stdout: PODMAN_INFO } : { code: null, stdout: '', stderr: 'spawn docker ENOENT' };
    if (args[0] === 'image') return have.has(args.at(-1)!) ? OK : { code: 125, stdout: '', stderr: 'no such image' };
    if (args[0] === 'ps') return { ...OK, stdout: ps };
    if (args[0] === 'pull') have.add(args.at(-1)!);
    return OK;
  }) as Exec & { calls: string[] };
  exec.calls = calls;
  return exec;
}

describe('deadContainers', () => {
  it('picks containers whose owner process is gone, from Podman and Docker label formats', () => {
    const ps = 'aaa map[interview-prep.owner:11 interview-prep.run:1]\nbbb interview-prep.owner=22,interview-prep.run=1\nccc map[interview-prep.owner:33]\n';
    expect(deadContainers(ps, (pid) => pid === 33)).toEqual(['aaa', 'bbb']);
  });
});

describe('createCodingService', () => {
  it('removes leftover containers of dead app processes only', async () => {
    const exec = fakeExec(new Set(), `dead map[interview-prep.owner:999999999]\nmine map[interview-prep.owner:${process.pid}]\n`);
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec });
    expect(await service.cleanup()).toBe(1);
    expect(exec.calls).toContain('podman rm -f --time 0 dead');
    expect(exec.calls.some((c) => c.endsWith(' mine'))).toBe(false);
  });

  it('marks the languages of a missing image as not set up and says how to set them up', async () => {
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec: fakeExec(new Set(['python@sha256:1'])) });
    const view = await service.view();
    expect(view.runtime).toMatchObject({ tool: 'podman', ready: true });
    expect(view.languages.python).toEqual({ available: true, version: 'PYTHON', message: null });
    expect(view.languages.typescript).toMatchObject({ available: false, message: expect.stringMatching(/^TypeScript is not set up yet\. Open Settings › Code runner/) });
    expect(view.images.find((i) => i.id === 'go')).toMatchObject({ state: 'missing' });
    const result = await service.runner.run({ language: 'go', code: '', fn: 'f', signature: null, compare: 'exact', examples: [{ args: [], expected: 1 }], hidden: [] });
    expect(result).toMatchObject({ status: 'runtime_missing', message: expect.stringMatching(/^Go is not set up yet/) });
  });

  it('sets up the missing images and shows them ready afterwards', async () => {
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec: fakeExec(new Set(['python@sha256:1'])) });
    const started = await service.setup();
    expect(started).toMatchObject({ started: true, view: { setup: { running: true, total: 5 } } });
    await service.settled();
    const view = await service.view();
    expect(view.images.every((i) => i.state === 'ready')).toBe(true);
    expect(view.setup).toMatchObject({ running: false, done: 5, error: null });
  });

  it('refuses a setup without a container tool', async () => {
    const none: Exec = async () => ({ code: null, stdout: '', stderr: 'spawn ENOENT' });
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec: none });
    expect(await service.setup()).toMatchObject({ started: false, noRuntime: true });
    expect((await service.view()).languages.java).toMatchObject({ available: false, message: expect.stringMatching(/no container tool works/) });
  });

  it('reads the tool and the images again on Check again', async () => {
    const have = new Set<string>();
    const exec = fakeExec(have);
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec });
    expect((await service.view()).languages.ruby.available).toBe(false);
    have.add('ruby@sha256:1');
    expect((await service.view()).languages.ruby.available).toBe(false);
    expect((await service.check()).languages.ruby.available).toBe(true);
  });

  it('does not keep a failed tool check, so the next view checks again without Check again (M10 gate)', async () => {
    let failing = true;
    const base = fakeExec(new Set(['ruby@sha256:1']));
    const exec: Exec = async (bin, args, options) => (failing && args[0] === 'info' && bin === 'podman' ? { code: 1, stdout: '', stderr: '' } : base(bin, args, options));
    const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec, wait: async () => {} });
    expect((await service.view()).languages.ruby.available).toBe(false);
    failing = false;
    expect((await service.view()).languages.ruby.available).toBe(true);
  });
});

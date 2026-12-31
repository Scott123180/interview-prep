import { describe, expect, it } from 'vitest';
import type { ImageSpec } from './config.ts';
import type { RuntimeInfo } from './detect.ts';
import type { Exec, ExecResult } from './exec.ts';
import { createImageSetup, imagesPresent } from './images.ts';

const RUNTIME: RuntimeInfo = { tool: 'podman', bin: 'podman', version: '5.7.0', rootless: true, cpuLimit: false };
const IMAGES: ImageSpec[] = [
  { id: 'python', label: 'Python 3.13', sizeMb: 48, languages: ['python'], source: { kind: 'pull', ref: 'docker.io/library/python@sha256:1' } },
  { id: 'go', label: 'Go 1.25', sizeMb: 263, languages: ['go'], source: { kind: 'build', file: '/c/go.Containerfile', dir: '/c', tag: 'localhost/interview-prep-go:abc', base: 'golang@sha256:2' } },
];
const OK: ExecResult = { code: 0, stdout: '', stderr: '' };

/** A fake tool: images listed in `present` exist; pulls and builds add them unless listed in `failing`. */
function fakeTool(present: string[], failing: string[] = []) {
  const have = new Set(present);
  const calls: string[] = [];
  let release: () => void = () => undefined;
  const gate = { hold: false };
  const exec: Exec = async (_bin, args) => {
    calls.push(args.join(' '));
    if (args[0] === 'image') return have.has(args.at(-1)!) ? OK : { code: 125, stdout: '', stderr: 'no such image' };
    if (gate.hold) await new Promise<void>((resolve) => (release = resolve));
    const ref = args[0] === 'pull' ? args.at(-1)! : args[args.indexOf('-t') + 1]!;
    if (failing.includes(ref)) return { code: 125, stdout: '', stderr: 'Error: network unreachable\nmore' };
    have.add(ref);
    return OK;
  };
  return { exec, calls, gate, release: () => release() };
}

describe('imagesPresent', () => {
  it('inspects each image by its digest or tag', async () => {
    const tool = fakeTool(['docker.io/library/python@sha256:1']);
    expect(await imagesPresent(tool.exec, RUNTIME, IMAGES)).toEqual(new Map([['python', true], ['go', false]]));
    expect(tool.calls).toEqual(['image inspect --format {{.Id}} docker.io/library/python@sha256:1', 'image inspect --format {{.Id}} localhost/interview-prep-go:abc']);
  });
});

describe('createImageSetup', () => {
  it('pulls by digest and builds from the Containerfile, one image at a time, counting progress', async () => {
    const tool = fakeTool([]);
    const done: number[] = [];
    const setup = createImageSetup({ images: IMAGES, exec: tool.exec, onDone: () => done.push(1) });
    await setup.start(RUNTIME);
    await setup.settled();
    expect(tool.calls.filter((c) => !c.startsWith('image'))).toEqual(['pull docker.io/library/python@sha256:1', 'build -t localhost/interview-prep-go:abc -f /c/go.Containerfile /c']);
    expect(setup.view()).toEqual({ running: false, done: 2, total: 2, current: null, error: null });
    expect(done).toEqual([1]);
  });

  it('shows the image in progress while it runs, and a second start returns the same setup', async () => {
    const tool = fakeTool([]);
    tool.gate.hold = true;
    const setup = createImageSetup({ images: IMAGES, exec: tool.exec });
    await setup.start(RUNTIME);
    await setup.start(RUNTIME);
    await new Promise((r) => setImmediate(r));
    expect(setup.view()).toMatchObject({ running: true, done: 0, total: 2, current: 'Python 3.13' });
    expect(setup.state('python')).toBe('setting_up');
    tool.gate.hold = false;
    tool.release();
    await setup.settled();
    expect(tool.calls.filter((c) => c.startsWith('pull'))).toHaveLength(1);
  });

  it('names the image and the error of a failed step and goes on with the others', async () => {
    const tool = fakeTool([], ['docker.io/library/python@sha256:1']);
    const setup = createImageSetup({ images: IMAGES, exec: tool.exec });
    await setup.start(RUNTIME);
    await setup.settled();
    expect(setup.view()).toMatchObject({ running: false, done: 2, total: 2, error: 'Python 3.13 could not be set up: Error: network unreachable' });
    expect(setup.state('python')).toBe('failed');
    expect(setup.failure('python')).toBe('Error: network unreachable');
  });

  it('does nothing when every image is there', async () => {
    const tool = fakeTool(['docker.io/library/python@sha256:1', 'localhost/interview-prep-go:abc']);
    const setup = createImageSetup({ images: IMAGES, exec: tool.exec });
    await setup.start(RUNTIME);
    expect(setup.view()).toEqual({ running: false, done: 0, total: 0, current: null, error: null });
  });
});

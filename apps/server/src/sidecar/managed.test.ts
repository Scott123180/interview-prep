import { describe, expect, it } from 'vitest';
import { createManagedSidecar } from './managed.ts';
import type { SidecarHandle } from './process.ts';

function fakeHandle() {
  let exit: (value: { code: number | null; detail: string }) => void = () => undefined;
  const exited = new Promise<{ code: number | null; detail: string }>((resolve) => (exit = resolve));
  const handle: SidecarHandle & { killed: boolean } = {
    port: 1,
    exited,
    killed: false,
    request: async () => ({ status: 200, json: {} }),
    kill() {
      handle.killed = true;
      exit({ code: null, detail: '' });
    },
  };
  return { handle, exit: (detail: string) => exit({ code: 1, detail }) };
}

function setup() {
  const launched: Array<ReturnType<typeof fakeHandle> & { settings: string }> = [];
  const managed = createManagedSidecar<string>({
    key: (s) => s,
    launch: async (settings) => {
      const h = { ...fakeHandle(), settings };
      launched.push(h);
      return h.handle;
    },
    crashed: (detail) => new Error(`crashed: ${detail}`),
  });
  return { managed, launched };
}

describe('createManagedSidecar', () => {
  it('launches once for callers that ask at the same time', async () => {
    const { managed, launched } = setup();
    const [a, b] = await Promise.all([managed.ensure('x'), managed.ensure('x')]);
    expect(a).toBe(b);
    expect(launched).toHaveLength(1);
  });

  it('relaunches when the settings key changes, stopping the old process', async () => {
    const { managed, launched } = setup();
    await managed.ensure('x');
    await managed.ensure('y');
    expect(launched.map((l) => l.settings)).toEqual(['x', 'y']);
    expect(launched[0]!.handle.killed).toBe(true);
  });

  it('records a crash when the process exits and launches again on the next use', async () => {
    const { managed, launched } = setup();
    await managed.ensure('x');
    launched[0]!.exit('Segmentation fault');
    await launched[0]!.handle.exited;
    await Promise.resolve();
    expect(managed.current()).toBeUndefined();
    expect(managed.failure()?.message).toBe('crashed: Segmentation fault');
    await managed.ensure('x');
    expect(launched).toHaveLength(2);
    expect(managed.failure()).toBeUndefined();
  });

  it('records a launch failure and reports launching while it starts', async () => {
    const managed = createManagedSidecar<string>({ key: (s) => s, launch: async () => Promise.reject(new Error('not installed')), crashed: (d) => new Error(d) });
    const started = managed.ensure('x');
    expect(managed.isLaunching()).toBe(true);
    await expect(started).rejects.toThrow('not installed');
    expect(managed.isLaunching()).toBe(false);
    expect(managed.failure()?.message).toBe('not installed');
  });

  it('stop waits for the exit and forgets the failure; fail() stops the current process', async () => {
    const { managed, launched } = setup();
    const handle = await managed.ensure('x');
    await managed.fail(new Error('timeout'), handle);
    expect(launched[0]!.handle.killed).toBe(true);
    expect(managed.failure()?.message).toBe('timeout');
    await managed.stop();
    expect(managed.failure()).toBeUndefined();
  });
});

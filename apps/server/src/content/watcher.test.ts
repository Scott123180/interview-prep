import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDebouncedWatcher, type WatchSource } from './watcher.ts';

/** A watch source the test drives by hand. */
function fakeSource() {
  const watches: { paths: string[]; emit: () => void; closed: boolean }[] = [];
  const source: WatchSource = async (paths, onEvent) => {
    const watch = { paths, emit: onEvent, closed: false };
    watches.push(watch);
    return { close: () => void (watch.closed = true) };
  };
  return { source, watches, latest: () => watches.at(-1)! };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createDebouncedWatcher', () => {
  it('calls back once after a burst of events goes quiet for the delay', async () => {
    const { source, latest } = fakeSource();
    const onSettled = vi.fn();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, onSettled });
    await watcher.watch(['/a']);

    latest().emit();
    vi.advanceTimersByTime(150);
    latest().emit();
    vi.advanceTimersByTime(150);
    latest().emit();
    expect(onSettled).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);

    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it('calls back again for events after the quiet period', async () => {
    const { source, latest } = fakeSource();
    const onSettled = vi.fn();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, onSettled });
    await watcher.watch(['/a']);

    latest().emit();
    vi.advanceTimersByTime(200);
    latest().emit();
    vi.advanceTimersByTime(200);

    expect(onSettled).toHaveBeenCalledTimes(2);
  });

  it('closes the previous watch when watching new paths', async () => {
    const { source, watches } = fakeSource();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, onSettled: vi.fn() });

    await watcher.watch(['/a', '/lib-1']);
    await watcher.watch(['/a', '/lib-2']);

    expect(watches.map((w) => [w.paths, w.closed])).toEqual([
      [['/a', '/lib-1'], true],
      [['/a', '/lib-2'], false],
    ]);
  });

  it('stops watching and drops a pending callback on close', async () => {
    const { source, latest } = fakeSource();
    const onSettled = vi.fn();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, onSettled });
    await watcher.watch(['/a']);

    latest().emit();
    await watcher.close();
    vi.advanceTimersByTime(500);

    expect(latest().closed).toBe(true);
    expect(onSettled).not.toHaveBeenCalled();
  });

  it('does not watch anything when given no paths', async () => {
    const { source, watches } = fakeSource();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, onSettled: vi.fn() });

    await watcher.watch([]);

    expect(watches).toEqual([]);
  });

  it('uses injected timers when given', async () => {
    const { source, latest } = fakeSource();
    const scheduled: (() => void)[] = [];
    const timers = { setTimeout: (fn: () => void) => scheduled.push(fn), clearTimeout: vi.fn() };
    const onSettled = vi.fn();
    const watcher = createDebouncedWatcher({ source, delayMs: 200, timers, onSettled });
    await watcher.watch(['/a']);

    latest().emit();
    scheduled[0]!();

    expect(onSettled).toHaveBeenCalledTimes(1);
  });
});

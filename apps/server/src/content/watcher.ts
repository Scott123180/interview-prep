import { watch } from 'chokidar';
import { isIgnoredForWatch } from './files.ts';

/** An open watch; resolved by the source once it is ready to report changes. */
export interface WatchHandle {
  close(): void | Promise<void>;
}

/** Calls `onEvent` for any change under `paths`. Injected so tests never touch real file watching. */
export type WatchSource = (paths: string[], onEvent: () => void) => Promise<WatchHandle>;

/** The clock used for debouncing; injectable for tests. */
export interface Timers {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

// Look up the globals at call time so test fake timers apply.
const globalTimers: Timers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface DebouncedWatcher {
  /** Replace the watched paths (closing the previous watch). No paths means watch nothing. */
  watch(paths: string[]): Promise<void>;
  close(): Promise<void>;
}

export interface DebouncedWatcherOptions {
  source: WatchSource;
  delayMs: number;
  timers?: Timers;
  /** Called once a burst of events has been quiet for `delayMs`. */
  onSettled: () => void;
}

/** Calls `fn` once `trigger` has been quiet for `ms`; `cancel` drops a pending call. */
function debounce(fn: () => void, ms: number, timers: Timers) {
  let pending: unknown;
  const cancel = () => {
    if (pending !== undefined) timers.clearTimeout(pending);
    pending = undefined;
  };
  const trigger = () => {
    cancel();
    pending = timers.setTimeout(() => {
      pending = undefined;
      fn();
    }, ms);
  };
  return { trigger, cancel };
}

/** Runs async steps one at a time, in call order, so overlapping calls never interleave. */
function serialized(): (step: () => Promise<void>) => Promise<void> {
  let chain: Promise<void> = Promise.resolve();
  return (step) => {
    const next = chain.then(step);
    chain = next.catch(() => undefined);
    return next;
  };
}

export function createDebouncedWatcher({ source, delayMs, timers = globalTimers, onSettled }: DebouncedWatcherOptions): DebouncedWatcher {
  const settle = debounce(onSettled, delayMs, timers);
  const serial = serialized();
  let handle: WatchHandle | undefined;
  const closeNow = async () => {
    settle.cancel();
    const previous = handle;
    handle = undefined;
    await previous?.close();
  };
  return {
    close: () => serial(closeNow),
    watch: (paths) =>
      serial(async () => {
        await closeNow();
        if (paths.length > 0) handle = await source(paths, settle.trigger);
      }),
  };
}

/** Real file watching with chokidar, limited to the content entries of each root (hidden names skipped). */
export const chokidarWatchSource: WatchSource = (paths, onEvent) => {
  const watcher = watch(paths, { ignoreInitial: true, ignored: (path: string) => isIgnoredForWatch(path, paths) });
  watcher.on('all', onEvent);
  watcher.on('error', (error) => console.error('Content watcher error:', error));
  // Resolve on ready, or on an error before ready, so a failed scan never hangs startup or a settings save.
  return new Promise((resolve) => {
    const done = () => resolve({ close: () => watcher.close() });
    watcher.once('ready', done);
    watcher.once('error', done);
  });
};

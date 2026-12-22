import type { SidecarHandle } from './process.ts';

export interface ManagedSidecarOptions<S> {
  /** Start the process for these settings; a thrown error is remembered as the last failure. */
  launch(settings: S): Promise<SidecarHandle>;
  /** Settings that need a fresh process when they change (the speech model, the voices folder). */
  key(settings: S): string;
  /** The failure recorded when the process exits on its own. */
  crashed(detail: string): Error;
}

export interface ManagedSidecar<S> {
  /** The running process for these settings, started (once for concurrent callers) when needed. */
  ensure(settings: S): Promise<SidecarHandle>;
  /** Stop the process (waiting for it to exit) and forget the last failure. */
  stop(): Promise<void>;
  current(): SidecarHandle | undefined;
  isLaunching(): boolean;
  failure(): Error | undefined;
  /** A request timed out or broke: stop that process if it is still the current one and remember why. */
  fail(error: Error, handle: SidecarHandle): Promise<void>;
}

/** The lifecycle shared by the speech sidecars (016, 017): start on use, restart on change, notice a crash. */
export function createManagedSidecar<S>(options: ManagedSidecarOptions<S>): ManagedSidecar<S> {
  let handle: SidecarHandle | undefined;
  let launchedWith = '';
  let launching: Promise<SidecarHandle> | undefined;
  let lastFailure: Error | undefined;

  function watch(started: SidecarHandle): void {
    void started.exited.then(({ detail }) => {
      if (handle !== started) return;
      handle = undefined;
      lastFailure = options.crashed(detail);
    });
  }

  async function stop(): Promise<void> {
    const current = handle ?? (await launching?.catch(() => undefined));
    handle = undefined;
    if (current) {
      current.kill();
      await current.exited;
    }
    lastFailure = undefined;
  }

  async function launch(settings: S): Promise<SidecarHandle> {
    try {
      const started = await options.launch(settings);
      handle = started;
      launchedWith = options.key(settings);
      lastFailure = undefined;
      watch(started);
      return started;
    } catch (error) {
      lastFailure = error as Error;
      throw error;
    } finally {
      launching = undefined;
    }
  }

  async function ensure(settings: S): Promise<SidecarHandle> {
    if (handle && launchedWith !== options.key(settings)) await stop();
    if (handle) return handle;
    launching ??= launch(settings);
    return launching;
  }

  async function fail(error: Error, failed: SidecarHandle): Promise<void> {
    if (handle === failed) await stop();
    lastFailure = error;
  }

  return { ensure, stop, fail, current: () => handle, isLaunching: () => launching !== undefined, failure: () => lastFailure };
}

import type { AudioOutput, PlaybackResult } from './output.ts';

/**
 * Test-only audio output: records each playback; `end()` finishes the current one as played,
 * `block()` as refused by the browser. With `auto`, every playback ends on its own at once.
 */
export function fakeOutput(options: { auto?: boolean } = {}) {
  const log = { plays: 0, stops: 0, ended: 0 };
  let finish: ((result: PlaybackResult) => void) | undefined;
  const settle = (result: PlaybackResult) => {
    const done = finish;
    finish = undefined;
    if (result === 'ended') log.ended += 1;
    done?.(result);
  };
  const output: AudioOutput = {
    play() {
      settle('stopped');
      log.plays += 1;
      const done = new Promise<PlaybackResult>((resolve) => (finish = resolve));
      if (options.auto) queueMicrotask(() => settle('ended'));
      return { done };
    },
    stop() {
      if (finish) log.stops += 1;
      settle('stopped');
    },
  };
  return { output, log, end: () => settle('ended'), block: () => settle('blocked'), playing: () => finish !== undefined };
}

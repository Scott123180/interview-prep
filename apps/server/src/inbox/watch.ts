import { watch } from 'chokidar';
import type { WatchSource } from '../content/index.ts';

/** Real watching of `inbox/` itself (depth 0, hidden names skipped) for the inbox's pickup (D-138). */
export const inboxWatchSource: WatchSource = (paths, onEvent) => {
  const watcher = watch(paths, { ignoreInitial: true, depth: 0, awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 }, ignored: (path: string) => /(^|[\\/])\.[^\\/]+$/.test(path) });
  watcher.on('add', onEvent);
  watcher.on('change', onEvent);
  watcher.on('error', (error) => console.error('Inbox watcher error:', error));
  return new Promise((resolve) => {
    const done = () => resolve({ close: () => watcher.close() });
    watcher.once('ready', done);
    watcher.once('error', done);
  });
};

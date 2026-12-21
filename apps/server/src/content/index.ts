import { fileURLToPath } from 'node:url';

// Public interface of the content module. Other server code imports from here only.
export { type ContentLibrary, type ContentLibraryOptions, createContentLibrary } from './library.ts';
export { type QueryResult, toSummary } from './query.ts';
export type { ContentRoots, ContentSnapshot } from './snapshot.ts';
export { chokidarWatchSource, type Timers, type WatchSource } from './watcher.ts';

/** The built-in seed content shipped in the repo (`content/`). */
export const BUILT_IN_CONTENT_DIR = fileURLToPath(new URL('../../../../content/', import.meta.url));

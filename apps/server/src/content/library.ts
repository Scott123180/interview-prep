import { stat } from 'node:fs/promises';
import type { ContentIssues, Question, QuestionQuery, Scale, TaxonomyWithCounts } from '@interview-prep/shared';
import { type QueryResult, queryQuestions, taxonomyWithCounts } from './query.ts';
import { buildSnapshot, type ContentRoots, type ContentSnapshot } from './snapshot.ts';
import { createDebouncedWatcher, type Timers, type WatchSource } from './watcher.ts';

/** The content index as the rest of the server sees it (plan.md, "Key design points"). */
export interface ContentLibrary {
  listQuestions(query: QuestionQuery): QueryResult;
  getQuestion(id: string): Question | undefined;
  taxonomy(): TaxonomyWithCounts;
  scale(): Scale;
  issues(): ContentIssues;
  /** The folders content is read from; writers use `libraryDir` (feature 003). */
  roots(): ContentRoots;
  /** The whole current snapshot (rubrics, personas, collections) for later features. */
  snapshot(): ContentSnapshot;
  /** Rebuild from the files; one build at a time, with at most one more queued. */
  reload(): Promise<void>;
  /** Switch to another library folder: watch it instead, then reload. */
  setLibraryDir(dir: string | undefined): Promise<void>;
  close(): Promise<void>;
}

export interface ContentLibraryOptions extends ContentRoots {
  /** Watch both roots and reload on change. Omit to load once (reload by hand). */
  watchSource?: WatchSource;
  timers?: Timers;
  /** Quiet period before a burst of changes triggers one reload (FR-017). */
  debounceMs?: number;
  /** Injected for tests; defaults to buildSnapshot. */
  build?: (roots: ContentRoots) => Promise<ContentSnapshot>;
  log?: (message: string, error: unknown) => void;
}

const DEFAULT_DEBOUNCE_MS = 200;

async function existing(paths: (string | undefined)[]): Promise<string[]> {
  const checks = await Promise.all(paths.map(async (p) => (p !== undefined && (await stat(p).catch(() => undefined))?.isDirectory() ? p : undefined)));
  return checks.filter((p): p is string => p !== undefined);
}

/** Run `task` one at a time; calls made while it runs share one extra run after it. */
function singleFlight(task: () => Promise<void>): () => Promise<void> {
  let running: Promise<void> | undefined;
  let queued: Promise<void> | undefined;
  const run = (): Promise<void> => {
    if (!running) return (running = task().finally(() => (running = undefined)));
    return (queued ??= running.then(() => {
      queued = undefined;
      return run();
    }));
  };
  return run;
}

/** Load both roots, then (optionally) keep watching them. */
export async function createContentLibrary(options: ContentLibraryOptions): Promise<ContentLibrary> {
  const { builtInDir, build = buildSnapshot, log = console.error } = options;
  let libraryDir = options.libraryDir;
  let current = await build({ builtInDir, libraryDir });
  const reload = singleFlight(async () => {
    try {
      current = await build({ builtInDir, libraryDir });
    } catch (error) {
      log('Content reload failed; keeping the previous index.', error);
    }
  });
  const watcher = options.watchSource
    ? createDebouncedWatcher({ source: options.watchSource, delayMs: options.debounceMs ?? DEFAULT_DEBOUNCE_MS, timers: options.timers, onSettled: () => void reload() })
    : undefined;
  const watchRoots = async () => watcher?.watch(await existing([builtInDir, libraryDir]));
  await watchRoots();

  return {
    listQuestions: (query) => queryQuestions(current, query),
    getQuestion: (id) => current.questionsById.get(id),
    taxonomy: () => taxonomyWithCounts(current),
    scale: () => current.scale,
    issues: () => ({ issues: [...current.issues], loadedAt: current.loadedAt.toISOString() }),
    snapshot: () => current,
    roots: () => ({ builtInDir, libraryDir }),
    reload,
    async setLibraryDir(dir) {
      libraryDir = dir;
      await watchRoots();
      await reload();
    },
    close: async () => watcher?.close(),
  };
}

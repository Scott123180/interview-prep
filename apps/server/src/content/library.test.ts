import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createContentLibrary, type ContentLibraryOptions } from './library.ts';
import { buildSnapshot, type ContentRoots, type ContentSnapshot } from './snapshot.ts';
import { questionMd, writeBuiltIn, writeTree } from './testing.ts';
import { chokidarWatchSource, type WatchSource } from './watcher.ts';

const tempDir = useTempDir();

async function setup(library: Record<string, string> = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(builtInDir, { 'questions/a.md': questionMd({ id: 'a' }) });
  await mkdir(libraryDir);
  await writeTree(libraryDir, library);
  return { dir, builtInDir, libraryDir };
}

function fakeWatch() {
  const watched: string[][] = [];
  let emit = () => {};
  const source: WatchSource = async (paths, onEvent) => {
    watched.push(paths);
    emit = onEvent;
    return { close: () => {} };
  };
  return { source, watched, emit: () => emit() };
}

/** A build the test releases by hand, counting calls. */
function controlledBuild() {
  const releases: (() => void)[] = [];
  const build = vi.fn(async (roots: ContentRoots): Promise<ContentSnapshot> => {
    await new Promise<void>((resolve) => releases.push(resolve));
    return buildSnapshot(roots);
  });
  return { build, releaseNext: () => releases.shift()?.() };
}

describe('createContentLibrary: reading', () => {
  it('answers list, get, taxonomy, scale and issues from the loaded files', async () => {
    const r = await setup({ 'questions/broken.md': questionMd({ tracks: ['x'] }) });
    const content = await createContentLibrary(r);

    const list = content.listQuestions({});

    expect(list.ok && list.questions.map((q) => q.id)).toEqual(['a']);
    expect(content.getQuestion('a')?.text).toContain('disagreed');
    expect(content.getQuestion('nope')).toBeUndefined();
    expect(content.taxonomy().total).toBe(1);
    expect(content.scale().tracks.em.levels).toHaveLength(2);
    expect(content.issues().issues).toEqual([expect.objectContaining({ field: 'tracks.0' })]);
    expect(Date.parse(content.issues().loadedAt)).not.toBeNaN();
  });

  it('reports its roots, following a library folder change', async () => {
    const r = await setup();
    const content = await createContentLibrary(r);
    expect(content.roots()).toEqual({ builtInDir: r.builtInDir, libraryDir: r.libraryDir });

    await content.setLibraryDir(join(r.dir, 'other'));

    expect(content.roots()).toEqual({ builtInDir: r.builtInDir, libraryDir: join(r.dir, 'other') });
  });
});

describe('createContentLibrary: reloading', () => {
  it('picks up edited, added and deleted files on reload', async () => {
    const r = await setup({ 'questions/mine.md': questionMd({}, 'Old?') });
    const content = await createContentLibrary(r);
    await writeFile(join(r.libraryDir, 'questions/mine.md'), questionMd({}, 'New?'));
    await writeFile(join(r.libraryDir, 'questions/extra.md'), questionMd());
    await rm(join(r.builtInDir, 'questions/a.md'));

    await content.reload();

    expect(content.getQuestion('mine')?.text).toBe('New?');
    expect(content.getQuestion('extra')).toBeDefined();
    expect(content.getQuestion('a')).toBeUndefined();
  });

  it('runs one build at a time and exactly one more for any reloads asked for meanwhile', async () => {
    const r = await setup();
    const { build, releaseNext } = controlledBuild();
    const creating = createContentLibrary({ ...r, build });
    releaseNext();
    const content = await creating;

    const reloads = [content.reload(), content.reload(), content.reload()];
    releaseNext();
    await vi.waitFor(() => expect(build).toHaveBeenCalledTimes(3));
    releaseNext();
    await Promise.all(reloads);

    expect(build).toHaveBeenCalledTimes(3);
  });

  it('keeps the previous index when a build fails', async () => {
    const r = await setup();
    const log = vi.fn();
    const build = vi.fn<ContentLibraryOptions['build'] & {}>().mockImplementationOnce(buildSnapshot).mockRejectedValueOnce(new Error('disk on fire'));
    const content = await createContentLibrary({ ...r, build, log });

    await content.reload();

    expect(content.getQuestion('a')).toBeDefined();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('reload'), expect.any(Error));
  });
});

describe('createContentLibrary: watching', () => {
  it('watches both existing roots and reloads after a change settles', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const r = await setup();
      const watch = fakeWatch();
      const content = await createContentLibrary({ ...r, watchSource: watch.source, debounceMs: 200 });
      await writeTree(r.libraryDir, { 'questions/new.md': questionMd() });

      watch.emit();
      vi.advanceTimersByTime(200);

      expect(watch.watched).toEqual([[r.builtInDir, r.libraryDir]]);
      await vi.waitFor(() => expect(content.getQuestion('new')).toBeDefined());
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not watch a library folder that does not exist', async () => {
    const r = await setup();
    const watch = fakeWatch();

    await createContentLibrary({ ...r, libraryDir: join(r.dir, 'missing'), watchSource: watch.source });

    expect(watch.watched).toEqual([[r.builtInDir]]);
  });

  it('loads and watches the new folder when the library folder changes', async () => {
    const r = await setup({ 'questions/old.md': questionMd() });
    const next = join(r.dir, 'next');
    await writeTree(next, { 'questions/fresh.md': questionMd() });
    const watch = fakeWatch();
    const content = await createContentLibrary({ ...r, watchSource: watch.source });

    await content.setLibraryDir(next);

    expect(content.getQuestion('fresh')).toBeDefined();
    expect(content.getQuestion('old')).toBeUndefined();
    expect(watch.watched.at(-1)).toEqual([r.builtInDir, next]);
  });

  it('sees a file written to the library with real file watching', async () => {
    const r = await setup();
    const content = await createContentLibrary({ ...r, watchSource: chokidarWatchSource, debounceMs: 20 });
    try {
      await writeTree(r.libraryDir, { 'questions/live.md': questionMd() });

      await vi.waitFor(() => expect(content.getQuestion('live')).toBeDefined(), { timeout: 5000, interval: 20 });
    } finally {
      await content.close();
    }
  });
});

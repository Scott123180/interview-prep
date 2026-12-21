import type { Dirent } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, sep } from 'node:path';
import type { LoadIssue, Origin } from '@interview-prep/shared';
import { fileIssue, WHOLE_FILE } from './issues.ts';
import type { SourceFile } from './parse.ts';

/** The content files found in one root (specs/002-content-library/contracts/files.md). */
export interface RootFiles {
  taxonomy?: SourceFile;
  scale?: SourceFile;
  questions: SourceFile[];
  collections: SourceFile[];
  rubrics: SourceFile[];
  personas: SourceFile[];
  /** Files that exist but cannot be read. */
  issues: LoadIssue[];
}

const YAML_EXTENSIONS = ['.yaml', '.yml'];
const GONE = new Set(['ENOENT', 'ENOTDIR']);

const isHiddenName = (name: string) => name.startsWith('.');

/** True when any path segment below `root` starts with a dot. */
export function isHiddenWithin(path: string, root: string): boolean {
  const rel = relative(root, path);
  return rel !== '' && !rel.startsWith('..') && rel.split(sep).some(isHiddenName);
}

/** The only entries of a root that hold content; everything else in the folder is ignored. */
const CONTENT_ENTRIES = new Set(['taxonomy.yaml', 'scale.yaml', 'questions', 'collections', 'rubrics', 'personas']);

/**
 * True for paths a watcher should skip: hidden ones, and anything under a root that is not a
 * content entry. A library folder set to `~` then costs one directory listing, not the whole tree.
 */
export function isIgnoredForWatch(path: string, roots: readonly string[]): boolean {
  const root = roots.find((r) => path === r || !relative(r, path).startsWith('..'));
  if (root === undefined || path === root) return false;
  return isHiddenWithin(path, root) || !CONTENT_ENTRIES.has(relative(root, path).split(sep)[0]!);
}

/** Where a listing happens, and where its problems go. */
interface ListContext {
  root: string;
  origin: Origin;
  issues: LoadIssue[];
}

/** A folder's entries; none when it is missing; an issue (and none) when it cannot be read. */
async function entries(ctx: ListContext, folder: string): Promise<Dirent[]> {
  const dir = join(ctx.root, folder);
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? '';
    if (!GONE.has(code)) ctx.issues.push(fileIssue({ file: dir, path: folder, origin: ctx.origin }, WHOLE_FILE, `The folder cannot be read (${code || (error as Error).message}).`));
    return [];
  }
}

const isFileLike = (entry: Dirent) => entry.isFile() || entry.isSymbolicLink();

/** Relative paths (`/`-separated) of matching files in `folder`, optionally at any depth; hidden names skipped. */
async function listFiles(ctx: ListContext, folder: string, extensions: string[], deep: boolean): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await entries(ctx, folder)) {
    if (isHiddenName(entry.name)) continue;
    const rel = `${folder}/${entry.name}`;
    if (entry.isDirectory() && deep) found.push(...(await listFiles(ctx, rel, extensions, deep)));
    else if (isFileLike(entry) && extensions.includes(extname(entry.name))) found.push(rel);
  }
  return found;
}

type ReadResult = SourceFile | LoadIssue | undefined;

/** The file's text; undefined when it is missing (or vanished since listing); an issue when unreadable. */
async function readSource(root: string, path: string, origin: Origin): Promise<ReadResult> {
  const file = join(root, path);
  try {
    return { file, path, origin, text: await readFile(file, 'utf8') };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? '';
    if (GONE.has(code)) return undefined;
    return fileIssue({ file, path, origin }, WHOLE_FILE, `The file cannot be read (${code || (error as Error).message}).`);
  }
}

const isSource = (r: ReadResult): r is SourceFile => r !== undefined && 'text' in r;
const isIssue = (r: ReadResult): r is LoadIssue => r !== undefined && 'severity' in r;

async function readAll(root: string, paths: string[], origin: Origin, issues: LoadIssue[]): Promise<SourceFile[]> {
  const results = await Promise.all(paths.sort().map((p) => readSource(root, p, origin)));
  issues.push(...results.filter(isIssue));
  return results.filter(isSource);
}

/** Read every content file under `root`. A missing root (or none) has no files and no issues; unreadable files and folders become issues. */
export async function readRoot(root: string | undefined, origin: Origin): Promise<RootFiles> {
  const issues: LoadIssue[] = [];
  if (root === undefined) return { questions: [], collections: [], rubrics: [], personas: [], issues };
  const ctx = { root, origin, issues };
  const read = async (folder: string, extensions: string[], deep = false) => readAll(root, await listFiles(ctx, folder, extensions, deep), origin, issues);
  const [single, questions, collections, rubrics, personas] = await Promise.all([
    readAll(root, ['taxonomy.yaml', 'scale.yaml'], origin, issues),
    read('questions', ['.md'], true),
    read('collections', YAML_EXTENSIONS),
    read('rubrics', YAML_EXTENSIONS),
    read('personas', ['.md']),
  ]);
  const byPath = (path: string) => single.find((s) => s.path === path);
  return { taxonomy: byPath('taxonomy.yaml'), scale: byPath('scale.yaml'), questions, collections, rubrics, personas, issues };
}

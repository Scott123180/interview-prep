import { mkdir, open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ENTITY_ID_PATTERN, type LoopFile, LoopFileSchema } from '@interview-prep/shared';
import { parseDocument, stringify } from 'yaml';
import type { ContentLibrary } from '../content/index.ts';
import { removeFile, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';

/** `loops/<id>.yaml` (specs/023-full-loop/contracts/files.md). */

const FOLDER = 'loops';
const WHOLE_FILE = '(file)';
const HEADER = '# A full loop (023): its rounds, in order, and the session each ran as.\n';

export interface LoopIssue {
  file: string;
  field: string;
  message: string;
}

export type LoopRead = { ok: true; loop: LoopFile; file: string } | { ok: false; issue: LoopIssue } | { ok: false; missing: true };

const render = (loop: LoopFile) => HEADER + stringify(loop, { lineWidth: 0 });

/** The loop file's text checked with the schema; problems name the file and the dotted field. */
export function readLoopText(text: string, file: string): LoopRead {
  const document = parseDocument(text);
  if (document.errors.length > 0) return { ok: false, issue: { file, field: WHOLE_FILE, message: `Not valid YAML: ${document.errors[0]!.message}` } };
  const parsed = LoopFileSchema.safeParse(document.toJS());
  if (parsed.success) return { ok: true, loop: parsed.data, file };
  const issue = parsed.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.map(String).join('.') || WHOLE_FILE, message: issue.message } };
}

/** Loop files in the library: create with a fresh id, read, write atomically, remove; `serialized` runs one read-change-write at a time. */
export function createLoopFiles(content: ContentLibrary) {
  const queue = serialized();
  const folder = async () => join(await writableLibrary(content.roots()), FOLDER);
  const fileOf = (dir: string, id: string) => join(dir, `${id}.yaml`);

  /** Reserve `<day>-<slug>-loop[-n]` with an exclusive create, so two loops never share an id (research R10). */
  async function create(day: string, slug: string, body: Omit<LoopFile, 'id'>): Promise<LoopFile> {
    const dir = await folder();
    await mkdir(dir, { recursive: true });
    for (let n = 1; ; n += 1) {
      const id = `${day}-${slug}-loop${n === 1 ? '' : `-${n}`}`;
      const loop: LoopFile = { id, ...body };
      try {
        const handle = await open(fileOf(dir, id), 'wx');
        await handle.writeFile(render(loop), 'utf8').finally(() => handle.close());
        return loop;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
    }
  }

  async function read(id: string): Promise<LoopRead> {
    const libraryDir = content.roots().libraryDir;
    if (!ENTITY_ID_PATTERN.test(id) || libraryDir === undefined) return { ok: false, missing: true };
    const file = fileOf(join(libraryDir, FOLDER), id);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    return text === undefined ? { ok: false, missing: true } : readLoopText(text, file);
  }

  return {
    create,
    read,
    write: async (loop: LoopFile) => writeFileAtomic(fileOf(await folder(), loop.id), render(loop)),
    remove: async (id: string) => removeFile(fileOf(await folder(), id)),
    /** Run one read-change-write of a loop at a time (research R9). */
    serialized: queue,
  };
}

export type LoopFiles = ReturnType<typeof createLoopFiles>;

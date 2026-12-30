import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type DiagramResponse, ENTITY_ID_PATTERN, type Language, LANGUAGES, type SceneElement, SceneFileSchema, SOLUTION_FILES } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import { serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import { readSessionText, type SessionIssue, type SessionRecord } from './sessionFile.ts';

const SESSION_FILE = 'session.md';
const SCRATCHPAD_FILE = 'scratchpad.md';
/** System design sessions (020): the scene in Excalidraw's JSON format and the notes (D-328). */
export const DIAGRAM_FILE = 'diagram.excalidraw';
export const NOTES_FILE = 'notes.md';

const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const sceneFile = (elements: readonly SceneElement[]) => ({ type: 'excalidraw', version: 2, source: 'interview-prep', elements, appState: { viewBackgroundColor: '#ffffff' }, files: {} });

export type StoredSession =
  | { ok: true; file: string; record: SessionRecord; scratchpad: string; notes: string; code: Partial<Record<Language, string>> }
  | { ok: false; issue: SessionIssue }
  | { ok: false; missing: true };

/** The solution files of a coding session (021), by language; missing files are left out. */
async function readSolutions(folder: string): Promise<Partial<Record<Language, string>>> {
  const read = await Promise.all(LANGUAGES.map(async (l) => [l, await readFile(join(folder, SOLUTION_FILES[l]), 'utf8').catch(() => undefined)] as const));
  return Object.fromEntries(read.filter(([, text]) => text !== undefined));
}

/** Session folders in the library: `sessions/<date>-<type>-<persona>[-n]/` (FR-026, FR-028). */
export function createSessionStore(content: ContentLibrary) {
  const queue = serialized();
  const sessionsDir = async () => join(await writableLibrary(content.roots()), 'sessions');
  const folder = async (id: string) => join(await sessionsDir(), id);

  /** Reserve a new folder (created at once, so two sessions never share one). */
  async function allocate(started: Date, type: string, persona: string): Promise<{ id: string; file: string }> {
    const root = await sessionsDir();
    await mkdir(root, { recursive: true });
    const base = `${localDate(started)}-${type}-${persona}`;
    for (let n = 1; ; n += 1) {
      const id = n === 1 ? base : `${base}-${n}`;
      try {
        await mkdir(join(root, id));
        return { id, file: join(root, id, SESSION_FILE) };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
    }
  }

  async function read(id: string): Promise<StoredSession> {
    const libraryDir = content.roots().libraryDir;
    if (!ENTITY_ID_PATTERN.test(id) || libraryDir === undefined) return { ok: false, missing: true };
    const file = join(libraryDir, 'sessions', id, SESSION_FILE);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) return { ok: false, missing: true };
    const parsed = readSessionText(text, file);
    if (!parsed.ok) return parsed;
    const scratchpad = await readFile(join(libraryDir, 'sessions', id, SCRATCHPAD_FILE), 'utf8').catch(() => '');
    const notes = parsed.record.frontMatter.design ? await readFile(join(libraryDir, 'sessions', id, NOTES_FILE), 'utf8').catch(() => '') : '';
    const code = parsed.record.frontMatter.coding ? await readSolutions(join(libraryDir, 'sessions', id)) : {};
    return { ok: true, file, record: parsed.record, scratchpad, notes, code };
  }

  /** The saved scene; `issue` names the file and the field when it cannot be read (contracts/files.md). */
  async function readDiagram(id: string): Promise<DiagramResponse> {
    const libraryDir = content.roots().libraryDir;
    if (!ENTITY_ID_PATTERN.test(id) || libraryDir === undefined) return { scene: null, issue: null };
    const text = await readFile(join(libraryDir, 'sessions', id, DIAGRAM_FILE), 'utf8').catch(() => undefined);
    if (text === undefined) return { scene: null, issue: null };
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (error) {
      return { scene: null, issue: `${DIAGRAM_FILE}: (file): ${(error as Error).message}` };
    }
    const parsed = SceneFileSchema.safeParse(json);
    if (parsed.success) return { scene: { elements: parsed.data.elements }, issue: null };
    const issue = parsed.error.issues[0]!;
    return { scene: null, issue: `${DIAGRAM_FILE}: ${issue.path.join('.') || '(file)'}: ${issue.message}` };
  }

  return {
    allocate,
    read,
    readDiagram,
    /** The scene as Excalidraw's JSON file, readable and reopenable in Excalidraw (D-328). */
    writeDiagram: (id: string, elements: readonly SceneElement[]) =>
      queue(async () => writeFileAtomic(join(await folder(id), DIAGRAM_FILE), `${JSON.stringify(sceneFile(elements), null, 2)}\n`)),
    /** A coding session's code in one language as a plain source file (021, D-349). */
    writeSolution: (id: string, language: Language, code: string) => queue(async () => writeFileAtomic(join(await folder(id), SOLUTION_FILES[language]), code)),
    writeNotes: (id: string, text: string) => queue(async () => writeFileAtomic(join(await folder(id), NOTES_FILE), text)),
    write: (id: string, text: string) => queue(async () => writeFileAtomic(join(await folder(id), SESSION_FILE), text)),
    writeScratchpad: (id: string, text: string) => queue(async () => writeFileAtomic(join(await folder(id), SCRATCHPAD_FILE), text)),
    /** An answer's audio at `<session>/<relative>` (016, only when keep audio is on). */
    writeAudio: (id: string, relative: string, bytes: Uint8Array) => queue(async () => writeFileAtomic(join(await folder(id), relative), bytes)),
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;

import { readdir, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { type AudioDeleted, ENTITY_ID_PATTERN, type SavedAudio } from '@interview-prep/shared';
import { isMap, isSeq, parseDocument } from 'yaml';
import { writeFileAtomic } from '../questionBank/index.ts';

/** Kept answer audio in session folders: replay, the Privacy count and delete all (017, D-263, D-272). */

export const AUDIO_FILE = /^answer-\d+\.(webm|ogg|m4a|wav)$/;
const MIME: Record<string, string> = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav' };
const FRONT_MATTER = /^---\n([\s\S]*?\n)---\n/;

export interface SavedAudioOptions {
  /** The library folder; undefined without one. */
  libraryDir: () => string | undefined;
  isRunning: (id: string) => boolean;
}

const list = (dir: string) => readdir(dir).catch(() => [] as string[]);

/** The session file without `audio` in its delivery entries; the rest of the file as it was. */
export function withoutAudio(text: string): string {
  const match = FRONT_MATTER.exec(text);
  if (!match) return text;
  const document = parseDocument(match[1]!);
  const delivery = document.get('delivery');
  if (!isSeq(delivery)) return text;
  for (const item of delivery.items) if (isMap(item)) item.delete('audio');
  return `---\n${document.toString({ flowCollectionPadding: false })}---\n${text.slice(match[0].length)}`;
}

export function createSavedAudio(options: SavedAudioOptions) {
  const sessionsDir = () => {
    const library = options.libraryDir();
    return library === undefined ? undefined : join(library, 'sessions');
  };

  /** Each session folder with its saved answer files. */
  async function folders(): Promise<Array<{ id: string; dir: string; files: string[] }>> {
    const root = sessionsDir();
    if (root === undefined) return [];
    const ids = (await list(root)).filter((id) => ENTITY_ID_PATTERN.test(id)).sort();
    const found = await Promise.all(ids.map(async (id) => ({ id, dir: join(root, id), files: (await list(join(root, id, 'audio'))).filter((f) => AUDIO_FILE.test(f)) })));
    return found.filter((f) => f.files.length > 0);
  }

  async function read(id: string, file: string): Promise<{ bytes: Uint8Array; mime: string } | undefined> {
    const root = sessionsDir();
    if (root === undefined || !ENTITY_ID_PATTERN.test(id) || !AUDIO_FILE.test(file)) return undefined;
    const bytes = await readFile(join(root, id, 'audio', file)).catch(() => undefined);
    return bytes ? { bytes: new Uint8Array(bytes), mime: MIME[file.split('.').pop()!]! } : undefined;
  }

  async function summary(): Promise<SavedAudio> {
    const all = await folders();
    const sizes = await Promise.all(all.flatMap((f) => f.files.map((name) => stat(join(f.dir, 'audio', name)).then((s) => s.size, () => 0))));
    return { recordings: sizes.length, sessions: all.length, bytes: sizes.reduce((a, b) => a + b, 0), running: all.filter((f) => options.isRunning(f.id)).length };
  }

  async function deleteAll(): Promise<AudioDeleted> {
    const result: AudioDeleted = { deleted: 0, sessions: 0, skipped: 0 };
    for (const folder of await folders()) {
      if (options.isRunning(folder.id)) {
        result.skipped += 1;
        continue;
      }
      const file = join(folder.dir, 'session.md');
      const text = await readFile(file, 'utf8').catch(() => undefined);
      if (text !== undefined) await writeFileAtomic(file, withoutAudio(text));
      await rm(join(folder.dir, 'audio'), { recursive: true, force: true });
      result.deleted += folder.files.length;
      result.sessions += 1;
    }
    return result;
  }

  return { read, summary, deleteAll };
}

export type SavedAudioStore = ReturnType<typeof createSavedAudio>;

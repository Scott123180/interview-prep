import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type SessionFrontMatter, SessionFrontMatterSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { parseFrontMatter } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createSavedAudio } from './audio.ts';
import { renderSessionFile } from './sessionFile.ts';

const tempDir = useTempDir();

const metrics = { seconds: 10, words: 20, wpm: 120, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } };
const frontMatter = (id: string, audio: boolean): SessionFrontMatter => ({
  id, started: '2026-12-21T09:30:00.000Z', ended: '2026-12-21T09:40:00.000Z', status: 'completed', type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', feedback: 'end',
  length: { questions: 1 }, source: { kind: 'random' }, ai: { provider: 'fake', model: 'm', effort: 'low' }, paused_ms: 0, questions: ['q-1'], answer_by: 'push-to-talk', answer_notes: [], coach_hints: [],
  time_to_start: [],
  delivery: [{ answer: 1, ...metrics, ...(audio ? { audio: 'audio/answer-1.webm' } : {}) }, { answer: 2, ...metrics, ...(audio ? { audio: 'audio/answer-2.wav' } : {}) }],
});
const entries = [{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Hello.' }, { speaker: 'you', kind: 'answer', question: 1, text: 'Hi.' }] as const;

async function session(libraryDir: string, id: string, files: Record<string, number> = {}) {
  const dir = join(libraryDir, 'sessions', id);
  await mkdir(join(dir, 'audio'), { recursive: true });
  const text = renderSessionFile({ frontMatter: frontMatter(id, Object.keys(files).length > 0), entries: [...entries], titles: ['Q one'], typeName: 'Behavioral' });
  await writeFile(join(dir, 'session.md'), `${text}`);
  for (const [name, size] of Object.entries(files)) await writeFile(join(dir, 'audio', name), new Uint8Array(size));
  return dir;
}

async function setup(running: string[] = []) {
  const libraryDir = join(await tempDir(), 'library');
  await mkdir(join(libraryDir, 'sessions'), { recursive: true });
  const audio = createSavedAudio({ libraryDir: () => libraryDir, isRunning: (id) => running.includes(id) });
  return { libraryDir, audio };
}

describe('saved answer audio: serving', () => {
  it('serves a saved answer with the MIME type of its extension', async () => {
    const { libraryDir, audio } = await setup();
    await session(libraryDir, '2026-12-21-behavioral-bar-raiser', { 'answer-1.webm': 5, 'answer-2.wav': 3 });
    expect(await audio.read('2026-12-21-behavioral-bar-raiser', 'answer-1.webm')).toEqual({ bytes: new Uint8Array(5), mime: 'audio/webm' });
    expect((await audio.read('2026-12-21-behavioral-bar-raiser', 'answer-2.wav'))?.mime).toBe('audio/wav');
  });

  it('serves nothing for a bad name, another folder, an unknown session or a missing file', async () => {
    const { libraryDir, audio } = await setup();
    await session(libraryDir, '2026-12-21-behavioral-bar-raiser', { 'answer-1.webm': 5 });
    for (const [id, file] of [['2026-12-21-behavioral-bar-raiser', '../session.md'], ['2026-12-21-behavioral-bar-raiser', 'answer-1.mp3'], ['2026-12-21-behavioral-bar-raiser', 'answer-3.webm'], ['nope', 'answer-1.webm'], ['../x', 'answer-1.webm']]) {
      expect(await audio.read(id!, file!)).toBeUndefined();
    }
  });
});

describe('saved answer audio: privacy', () => {
  it('counts the saved recordings, the sessions with any and their size', async () => {
    const { libraryDir, audio } = await setup();
    await session(libraryDir, '2026-12-21-behavioral-bar-raiser', { 'answer-1.webm': 5, 'answer-2.wav': 3 });
    await session(libraryDir, '2026-12-22-behavioral-bar-raiser', { 'answer-1.webm': 10 });
    await session(libraryDir, '2026-12-23-behavioral-bar-raiser');
    expect(await audio.summary()).toEqual({ recordings: 3, sessions: 2, bytes: 18, running: 0 });
  });

  it('deletes every saved recording and the audio entries of the session files, keeping the rest', async () => {
    const { libraryDir, audio } = await setup();
    const dir = await session(libraryDir, '2026-12-21-behavioral-bar-raiser', { 'answer-1.webm': 5, 'answer-2.wav': 3 });
    expect(await audio.deleteAll()).toEqual({ deleted: 2, sessions: 1, skipped: 0 });
    expect(await readdir(dir)).toEqual(['session.md']);
    const text = await readFile(join(dir, 'session.md'), 'utf8');
    const parsed = parseFrontMatter(text);
    const fm = SessionFrontMatterSchema.parse(parsed.ok ? parsed.data : {});
    expect(fm.delivery).toEqual([{ answer: 1, ...metrics }, { answer: 2, ...metrics }]);
    expect(text).toContain('**You:** Hi.');
    expect(await audio.summary()).toEqual({ recordings: 0, sessions: 0, bytes: 0, running: 0 });
  });

  it('skips a running session', async () => {
    const { libraryDir, audio } = await setup(['2026-12-21-behavioral-bar-raiser']);
    const dir = await session(libraryDir, '2026-12-21-behavioral-bar-raiser', { 'answer-1.webm': 5 });
    expect((await audio.summary()).running).toBe(1);
    expect(await audio.deleteAll()).toEqual({ deleted: 0, sessions: 0, skipped: 1 });
    expect(await readdir(join(dir, 'audio'))).toEqual(['answer-1.webm']);
  });

  it('has nothing to count or delete without a library', async () => {
    const audio = createSavedAudio({ libraryDir: () => undefined, isRunning: () => false });
    expect(await audio.summary()).toEqual({ recordings: 0, sessions: 0, bytes: 0, running: 0 });
    expect(await audio.deleteAll()).toEqual({ deleted: 0, sessions: 0, skipped: 0 });
  });
});

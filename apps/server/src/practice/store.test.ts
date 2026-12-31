import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SessionFrontMatter, TranscriptEntry } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { renderSessionFile } from './sessionFile.ts';
import { createSessionStore } from './store.ts';

const tempDir = useTempDir();

async function store() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir });
  return { libraryDir, store: createSessionStore(content) };
}

const frontMatter: SessionFrontMatter = {
  id: '2026-12-21-behavioral-bar-raiser',
  started: '2026-12-21T09:30:00.000Z',
  status: 'active',
  type: 'behavioral',
  level: 'senior_em',
  persona: 'bar-raiser',
  pushback: 'high',
  feedback: 'end',
  length: { questions: 1 },
  source: { kind: 'random' },
  ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
  paused_ms: 0,
  questions: ['q-1'],
  delivery: [],
  time_to_start: [],
  answer_notes: [],
  coach_hints: [],
};
const entries: TranscriptEntry[] = [{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Hello. Tell me…' }];
const record = { frontMatter, entries, titles: ['Q one'], typeName: 'Behavioral' };

describe('createSessionStore', () => {
  it('names the folder by local date, type and persona, adding -2 when it is taken', async () => {
    const { store: s, libraryDir } = await store();
    const started = new Date(2026, 11, 21, 9, 30);
    const first = await s.allocate(started, 'behavioral', 'bar-raiser');
    const second = await s.allocate(started, 'behavioral', 'bar-raiser');
    expect([first.id, second.id]).toEqual(['2026-12-21-behavioral-bar-raiser', '2026-12-21-behavioral-bar-raiser-2']);
    expect(first.file).toBe(join(libraryDir, 'sessions', first.id, 'session.md'));
  });

  it('writes session.md and reads it back as the same record', async () => {
    const { store: s } = await store();
    const { id, file } = await s.allocate(new Date(2026, 11, 21), 'behavioral', 'bar-raiser');
    const fm = { ...frontMatter, id };
    await s.write(id, renderSessionFile({ ...record, frontMatter: fm }));
    expect(await readFile(file, 'utf8')).toContain('## Question 1 · Q one');
    expect(await s.read(id)).toEqual({ ok: true, file, record: { frontMatter: fm, entries, titles: ['Q one'] }, scratchpad: '', notes: '', code: {} });
  });

  it('serializes writes so the last one wins', async () => {
    const { store: s } = await store();
    const { id, file } = await s.allocate(new Date(2026, 11, 21), 'behavioral', 'bar-raiser');
    await Promise.all(['one', 'two', 'three'].map((text) => s.write(id, text)));
    expect(await readFile(file, 'utf8')).toBe('three');
  });

  it('saves and reads the scratchpad next to the session', async () => {
    const { store: s, libraryDir } = await store();
    const { id } = await s.allocate(new Date(2026, 11, 21), 'behavioral', 'bar-raiser');
    await s.writeScratchpad(id, 'my notes');
    expect(await readFile(join(libraryDir, 'sessions', id, 'scratchpad.md'), 'utf8')).toBe('my notes');
  });

  it('reports a bad front matter field naming the file and the field', async () => {
    const { store: s, libraryDir } = await store();
    const file = join(libraryDir, 'sessions', 'x', 'session.md');
    await mkdir(join(libraryDir, 'sessions', 'x'), { recursive: true });
    await writeFile(file, renderSessionFile({ ...record, frontMatter: { ...frontMatter, id: 'x' } }).replace('status: active', 'status: paused'));
    expect(await s.read('x')).toEqual({ ok: false, issue: { file, field: 'status', message: expect.any(String) } });
  });

  it('reports a transcript problem by line', async () => {
    const { store: s, libraryDir } = await store();
    const file = join(libraryDir, 'sessions', 'y', 'session.md');
    await mkdir(join(libraryDir, 'sessions', 'y'), { recursive: true });
    await writeFile(file, renderSessionFile({ ...record, frontMatter: { ...frontMatter, id: 'y' } }).replace('## Question 1', 'stray\n\n## Question 1'));
    expect(await s.read('y')).toMatchObject({ ok: false, issue: { file, field: expect.stringMatching(/^transcript: line \d+$/) } });
  });

  it('finds nothing for unknown or invalid ids', async () => {
    const { store: s } = await store();
    expect(await s.read('nope')).toEqual({ ok: false, missing: true });
    expect(await s.read('../etc')).toEqual({ ok: false, missing: true });
  });

  it('refuses to create a session without a library folder', async () => {
    const content = await createContentLibrary({ builtInDir: join(await tempDir(), 'none') });
    await expect(createSessionStore(content).allocate(new Date(), 'behavioral', 'p')).rejects.toMatchObject({ code: 'no_library', status: 409 });
  });
});

describe('system design files (020)', () => {
  it('writes the scene as Excalidraw JSON and reads its elements back', async () => {
    const { store: s, libraryDir } = await store();
    const { id } = await s.allocate(new Date(2026, 11, 22), 'system-design', 'staff-engineer');
    await s.writeDiagram(id, [{ id: 'a', type: 'rectangle', x: 1 }]);
    expect(JSON.parse(await readFile(join(libraryDir, 'sessions', id, 'diagram.excalidraw'), 'utf8'))).toMatchObject({ type: 'excalidraw', source: 'interview-prep' });
    expect(await s.readDiagram(id)).toEqual({ scene: { elements: [{ id: 'a', type: 'rectangle', x: 1 }] }, issue: null });
  });

  it('reports no scene when nothing was drawn, and names the file and field of a bad one', async () => {
    const { store: s, libraryDir } = await store();
    const { id } = await s.allocate(new Date(2026, 11, 22), 'system-design', 'staff-engineer');
    expect(await s.readDiagram(id)).toEqual({ scene: null, issue: null });
    await writeFile(join(libraryDir, 'sessions', id, 'diagram.excalidraw'), '{ not json');
    expect((await s.readDiagram(id)).issue).toMatch(/^diagram\.excalidraw: \(file\): /);
    await writeFile(join(libraryDir, 'sessions', id, 'diagram.excalidraw'), JSON.stringify({ type: 'excalidraw', version: 2, elements: [{ type: 'rectangle' }] }));
    expect((await s.readDiagram(id)).issue).toMatch(/^diagram\.excalidraw: elements\.0\.id: /);
  });
});

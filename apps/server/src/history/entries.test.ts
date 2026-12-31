import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { listOptions, roleNamesOf, toEntry } from './entries.ts';
import { createSessionIndex, isValid, type ValidSession } from './sessionIndex.ts';
import { feedbackMd, sessionMd, SOLVED, soloMd, writeHistoryContent, writeSessions } from './testing.ts';

const tempDir = useTempDir();
const A = '2026-12-09-behavioral-hiring-manager';

async function setup(files: Record<string, string>) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const libraryDir = join(dir, 'library');
  await writeHistoryContent(builtInDir);
  await writeSessions(libraryDir, files);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const sessions = (await createSessionIndex({ libraryDir: () => libraryDir }).load()).filter(isValid);
  return { snapshot: content.snapshot(), sessions: sessions.sort((a, b) => a.id.localeCompare(b.id)) as ValidSession[] };
}

describe('toEntry', () => {
  it('names the type, level and persona from the content and sums up the report', async () => {
    const { snapshot, sessions } = await setup({ [`${A}/session.md`]: sessionMd({ id: A, paused_ms: 60_000 }), [`${A}/feedback.md`]: feedbackMd(A) });
    expect(toEntry(sessions[0]!, { snapshot, running: () => false })).toEqual({
      id: A,
      startedAt: '2026-12-09T16:00:00.000Z',
      endedAt: '2026-12-09T16:28:00.000Z',
      status: 'completed',
      type: { id: 'behavioral', name: 'Behavioral' },
      level: { id: 'senior_em', name: 'Senior EM' },
      persona: { id: 'hiring-manager', name: 'Hiring manager' },
      questionCount: 2,
      durationMs: 27 * 60_000,
      report: { state: 'ready', signal: 'lean-hire' },
      match: null,
      role: null,
      round: null,
      loop: null,
      planWeek: null,
      planItems: [],
      solo: null,
    });
  });

  it('falls back to ids for names no longer in the content', async () => {
    const { snapshot, sessions } = await setup({ [`${A}/session.md`]: sessionMd({ id: A, persona: 'gone-persona', level: 'principal_x' }) });
    const entry = toEntry(sessions[0]!, { snapshot, running: () => false });
    expect(entry.persona).toEqual({ id: 'gone-persona', name: 'gone-persona' });
    expect(entry.level).toEqual({ id: 'principal_x', name: 'principal_x' });
  });

  it('reports a file still marked active as running only when the practice service runs it', async () => {
    const { snapshot, sessions } = await setup({ [`${A}/session.md`]: sessionMd({ id: A, status: 'active', ended: null }) });
    expect(toEntry(sessions[0]!, { snapshot, running: () => true })).toMatchObject({ status: 'active', endedAt: null, durationMs: null });
    expect(toEntry(sessions[0]!, { snapshot, running: () => false }).status).toBe('interrupted');
  });

  it('marks an unreadable report as invalid and a missing one as none', async () => {
    const B = '2026-12-10-behavioral-bar-raiser';
    const { snapshot, sessions } = await setup({ [`${A}/session.md`]: sessionMd({ id: A }), [`${B}/session.md`]: sessionMd({ id: B }), [`${B}/feedback.md`]: feedbackMd(B, 'maybe') });
    const ctx = { snapshot, running: () => false };
    expect(toEntry(sessions[0]!, ctx).report).toEqual({ state: 'none', signal: null });
    expect(toEntry(sessions[1]!, ctx).report).toEqual({ state: 'invalid', signal: null });
  });
});

describe('listOptions', () => {
  it('offers the types, subcategories and personas present, in taxonomy order and by name', async () => {
    const B = '2026-12-10-coding-bar-raiser';
    const { snapshot, sessions } = await setup({
      [`${A}/session.md`]: sessionMd({ id: A }),
      [`${B}/session.md`]: sessionMd({ id: B, type: 'coding', persona: 'bar-raiser', questions: ['q-graph', 'q-deleted'], titles: ['Shortest path', 'Gone'] }),
    });
    expect(listOptions(sessions, snapshot)).toEqual({
      types: [{ id: 'behavioral', name: 'Behavioral' }, { id: 'coding', name: 'Coding' }],
      subcategories: [
        { id: 'conflict', name: 'Conflict', type: 'behavioral' },
        { id: 'failure', name: 'Failure', type: 'behavioral' },
        { id: 'graphs', name: 'Graphs', type: 'coding' },
      ],
      personas: [{ id: 'bar-raiser', name: 'Bar raiser' }, { id: 'hiring-manager', name: 'Hiring manager' }],
      roles: [],
    });
  });
});

describe('role sessions (011)', () => {
  it('names the role by its company, or by its slug when the role is gone, and keeps the round', async () => {
    const B = '2026-12-10-behavioral-bar-raiser';
    const { snapshot, sessions } = await setup({
      [`${A}/session.md`]: sessionMd({ id: A, role: 'northwind', round: 'Onsite' }),
      [`${B}/session.md`]: sessionMd({ id: B, role: 'gone-role' }),
    });
    const ctx = { snapshot, running: () => false, roleNames: new Map([['northwind', 'Northwind Robotics']]) };
    expect(toEntry(sessions[0]!, ctx)).toMatchObject({ role: { id: 'northwind', name: 'Northwind Robotics' }, round: 'Onsite' });
    expect(toEntry(sessions[1]!, ctx)).toMatchObject({ role: { id: 'gone-role', name: 'gone-role' }, round: null });
    expect(listOptions(sessions, snapshot, ctx.roleNames).roles).toEqual([{ id: 'gone-role', name: 'gone-role' }, { id: 'northwind', name: 'Northwind Robotics' }]);
  });

  it('adds the title when two roles share a company, so the Role filter can tell them apart', () => {
    const names = roleNamesOf([
      { slug: 'acme-em', company: 'Acme', title: 'EM' },
      { slug: 'acme-staff', company: 'Acme', title: 'Staff Engineer' },
      { slug: 'northwind', company: 'Northwind Robotics', title: 'Senior EM' },
    ]);
    expect([...names.values()]).toEqual(['Acme · EM', 'Acme · Staff Engineer', 'Northwind Robotics']);
  });

describe('solo attempts in History (036)', () => {
  const S = '2026-12-20-solo-q-graph';

  it('lists a solo attempt as Solo coding with its problem and result in place of a status', async () => {
    const { snapshot, sessions } = await setup({ [`${S}/session.md`]: soloMd({ id: S, solo: { solved: SOLVED, reference_at_ms: 1000, hints: [{ rung: 1, at_ms: 5, text: 'Use a queue.' }] } }) });
    const entry = toEntry(sessions[0]!, { snapshot, running: () => true });
    expect(entry).toMatchObject({ type: { id: 'solo-coding', name: 'Solo coding' }, persona: { id: '', name: 'No interviewer' }, status: 'completed', questionCount: 1 });
    expect(entry.solo).toEqual({ problem: 'Shortest path', result: 'solved-with-help', language: 'python', timeMs: 600_000, hints: 1 });
  });

  it('offers Solo coding as a type and leaves it out of the personas', async () => {
    const { snapshot, sessions } = await setup({ [`${S}/session.md`]: soloMd({ id: S }), [`${A}/session.md`]: sessionMd({ id: A }) });
    const options = listOptions(sessions, snapshot);
    expect(options.types.map((t) => t.name)).toEqual(['Behavioral', 'Solo coding']);
    expect(options.personas.map((p) => p.id)).toEqual(['hiring-manager']);
  });
});
});

import type { LoopFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { fact } from '../plan/testing.ts';
import { loopView, type LoopNames } from './view.ts';

const names: LoopNames = {
  type: (id) => ({ behavioral: 'Behavioral', 'system-design': 'System design' })[id] ?? id,
  persona: (id) => ({ 'bar-raiser': 'Bar raiser', 'staff-engineer': 'Staff engineer' })[id] ?? id,
  level: (id) => (id === 'senior_em' ? 'Senior EM' : id),
  role: null,
};

const loop = (sessions: (string | undefined)[], extra: Partial<LoopFile> = {}): LoopFile => ({
  id: '2026-12-30-em-loop',
  created: '2026-12-30T09:00:00.000Z',
  level: 'senior_em',
  length: { minutes: 45 },
  rounds: sessions.map((session, i) => ({ name: i === 0 ? 'Values' : 'System design', type: i === 0 ? 'behavioral' : 'system-design', persona: i === 0 ? 'bar-raiser' : 'staff-engineer', ...(session ? { session } : {}) })),
  ...extra,
});

const view = (file: LoopFile, facts: ReturnType<typeof fact>[]) => loopView(file, '/lib/loops/x.yaml', new Map(facts.map((f) => [f.id, f])), names);

describe('loopView', () => {
  it('describes a new loop: rounds not started, the first next, no debrief', () => {
    const v = view(loop([undefined, undefined]), []);
    expect(v).toMatchObject({ id: '2026-12-30-em-loop', file: '/lib/loops/x.yaml', title: 'Senior EM loop', role: null, level: { id: 'senior_em', name: 'Senior EM' }, createdAt: '2026-12-30T09:00:00.000Z', next: 1, running: null, finished: false, debrief: null });
    expect(v.rounds[1]).toEqual({ number: 2, name: 'System design', type: { id: 'system-design', name: 'System design' }, persona: { id: 'staff-engineer', name: 'Staff engineer' }, minutes: 45, session: null, status: 'not-started', report: null, gradable: false });
  });

  it('marks a running round and the next one after it', () => {
    const v = view(loop(['s1', undefined]), [fact('s1', { status: 'active' })]);
    expect(v).toMatchObject({ running: 1, next: 2, finished: false });
    expect(v.rounds[0]).toMatchObject({ session: 's1', status: 'active', report: null });
  });

  it('treats a session that is gone as not started (research R9)', () => {
    const v = view(loop(['gone', undefined]), []);
    expect(v.rounds[0]).toMatchObject({ session: null, status: 'not-started' });
    expect(v.next).toBe(1);
  });

  it('shows each report and the debrief once every round is graded', () => {
    const facts = [fact('s1', { status: 'completed', signal: 'hire', score: 3.84 }), fact('s2', { status: 'interrupted', signal: 'lean-no', score: 2.6 })];
    const v = view(loop(['s1', 's2']), facts);
    expect(v.rounds.map((r) => r.report)).toEqual([{ signal: 'hire', score: 3.8 }, { signal: 'lean-no', score: 2.6 }]);
    expect(v).toMatchObject({ next: null, running: null, finished: true, debrief: { signal: 'lean-no', strongest: 1, weakest: 2 } });
  });

  it('marks ended, answered, ungraded rounds gradable and leaves a round with nothing to grade out of the debrief', () => {
    const ungraded = view(loop(['s1', 's2']), [fact('s1', { status: 'completed' }), fact('s2', { status: 'ended-early', answered: false })]);
    expect(ungraded.rounds.map((r) => r.gradable)).toEqual([true, false]);
    expect(ungraded.debrief).toBeNull();
    const graded = view(loop(['s1', 's2']), [fact('s1', { status: 'completed', signal: 'hire', score: 3.8 }), fact('s2', { status: 'ended-early', answered: false })]);
    expect(graded.rounds.map((r) => r.gradable)).toEqual([false, false]);
    expect(graded.debrief).toEqual({ signal: 'hire', strongest: 1, weakest: 1 });
  });

  it('names a role loop by its company and gives no minutes for a question count', () => {
    const v = loopView(loop([undefined], { role: 'northwind', length: { questions: 3 } }), '/f', new Map(), { ...names, role: { slug: 'northwind', name: 'Northwind Robotics' } });
    expect(v.title).toBe('Northwind Robotics · Senior EM loop');
    expect(v.role).toEqual({ slug: 'northwind', name: 'Northwind Robotics' });
    expect(v.rounds[0]!.minutes).toBeNull();
  });

  it('gives design rounds their base minutes for a question count', () => {
    const v = view(loop([undefined, undefined], { length: { questions: 3 } }), []);
    expect(v.rounds.map((r) => r.minutes)).toEqual([null, 45]);
  });
});

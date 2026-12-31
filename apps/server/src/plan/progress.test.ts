import { describe, expect, it } from 'vitest';
import { progressOf } from './progress.ts';
import { fact, planItem, planWith } from './testing.ts';

const mock = planItem('i1', { kind: 'mock', category: 'behavioral' });
const roleMock = planItem('i2', { kind: 'mock', layer: 'northwind', question: 'q-incident', category: 'behavioral' });

describe('progressOf', () => {
  it('marks a mock done by a finished session of its category in its week', () => {
    const progress = progressOf(planWith([[mock]]), [fact('s1')]);
    expect(progress.get('i1')).toEqual({ status: 'done', doneBy: 'session', session: 's1' });
  });

  it('needs the session in the item’s week', () => {
    expect(progressOf(planWith([[], [mock]]), [fact('s1')]).get('i1')?.status).toBe('todo');
  });

  it('matches an item with a question only by that question, and an overlay item only for its role', () => {
    const plan = planWith([[roleMock]]);
    expect(progressOf(plan, [fact('s1', { questions: ['q-incident'] })]).get('i2')?.status).toBe('todo');
    expect(progressOf(plan, [fact('s1', { questions: ['q-other'], role: 'northwind' })]).get('i2')?.status).toBe('todo');
    expect(progressOf(plan, [fact('s1', { questions: ['q-incident'], role: 'northwind', type: 'coding' })]).get('i2')).toMatchObject({ status: 'done', session: 's1' });
  });

  it('counts a role session toward a foundation item', () => {
    expect(progressOf(planWith([[mock]]), [fact('s1', { role: 'northwind' })]).get('i1')?.status).toBe('done');
  });

  it('ignores running sessions, sessions without an answer and kinds other than mock and drill', () => {
    const story = planItem('i3', { kind: 'story', category: 'behavioral' });
    const plan = planWith([[mock, story]]);
    const progress = progressOf(plan, [fact('s1', { status: 'active' }), fact('s2', { answered: false }), fact('s3', { started: '2026-12-23T10:00:00.000Z', day: '2026-12-23' })]);
    expect(progress.get('i1')?.session).toBe('s3');
    expect(progress.get('i3')?.status).toBe('todo');
  });

  it('lets one session complete one item, oldest session first, first listed item first', () => {
    const second = planItem('i4', { kind: 'drill', category: 'behavioral' });
    const progress = progressOf(planWith([[mock, second]]), [fact('late', { started: '2026-12-24T10:00:00.000Z', day: '2026-12-24' }), fact('early')]);
    expect([progress.get('i1')?.session, progress.get('i4')?.session]).toEqual(['early', 'late']);
  });

  it('keeps hand states and never lets a session overwrite them', () => {
    const plan = planWith([[{ ...mock, status: 'skipped' }, planItem('i5', { status: 'done' })]]);
    const progress = progressOf(plan, [fact('s1')]);
    expect(progress.get('i1')).toEqual({ status: 'skipped', doneBy: null, session: null });
    expect(progress.get('i5')).toEqual({ status: 'done', doneBy: 'you', session: null });
  });

  describe('solo attempts (036, D-558 answer 4)', () => {
    const solo = (id: string, solved: boolean) => fact(id, { type: 'solo-coding', questions: ['q-graph'], answered: solved, solo: { question: 'q-graph', language: 'python', solved, withHelp: false, solveMs: solved ? 1 : null, timeMs: 1, hints: 0, firstSubmit: solved, submitted: true, hidden: null } });

    it('counts a solved attempt for a coding drill and for a drill of its problem', () => {
      const plan = planWith([[planItem('i1', { kind: 'drill', category: 'coding' }), planItem('i2', { kind: 'drill', question: 'q-graph' })]]);
      const progress = progressOf(plan, [solo('a', true), solo('b', true)]);
      expect(progress.get('i1')).toMatchObject({ status: 'done', session: 'a' });
      expect(progress.get('i2')).toMatchObject({ status: 'done', session: 'b' });
    });

    it('never counts for a mock, another category or an unsolved attempt', () => {
      const plan = planWith([[planItem('i1', { kind: 'mock', category: 'coding' }), planItem('i2', { kind: 'drill', category: 'behavioral' }), planItem('i3', { kind: 'drill', category: 'coding' })]]);
      const progress = progressOf(plan, [solo('a', true), solo('b', false)]);
      expect(progress.get('i1')?.status).toBe('todo');
      expect(progress.get('i2')?.status).toBe('todo');
      expect(progress.get('i3')).toMatchObject({ status: 'done', session: 'a' });
    });
  });
});

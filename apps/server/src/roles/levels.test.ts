import type { CalibrationAnswer } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { isStale, withConfirmed, withEdit, withSuggestion } from './levels.ts';
import { makeRole } from './testing.ts';

const T1 = '2026-12-18T10:00:00.000Z';
const T2 = '2026-12-19T10:00:00.000Z';
const answer: CalibrationAnswer = { level: 'senior_em', confidence: 'high', rationale: 'Scope fits.', evidence: [{ source: 'title', text: 'Senior' }] };

describe('withSuggestion', () => {
  it('stores the answer as a suggested level when none is confirmed', () => {
    const { role, events } = withSuggestion(makeRole({ levelName: 'M2' }), answer, T1, 'M2');
    expect(role.level).toEqual({ id: 'senior_em', status: 'suggested', setBy: 'ai', confidence: 'high', rationale: 'Scope fits.', evidence: answer.evidence, forLevelName: 'M2', at: T1, confirmedAt: null });
    expect(role.suggestion).toBeNull();
    expect(events).toEqual([{ at: T1, kind: 'level-suggested', level: 'senior_em', confidence: 'high' }]);
  });

  it('keeps a confirmed level and puts the answer beside it', () => {
    const confirmed = withConfirmed(makeRole(), 'em', T1).role;
    const { role } = withSuggestion(confirmed, answer, T2, null);
    expect(role.level).toEqual(confirmed.level);
    expect(role.suggestion).toEqual({ id: 'senior_em', confidence: 'high', rationale: 'Scope fits.', evidence: answer.evidence, forLevelName: null, at: T2 });
  });
});

describe('withConfirmed', () => {
  it('confirms the suggested level as the AI set it', () => {
    const suggested = withSuggestion(makeRole(), answer, T1, null).role;
    const { role, events } = withConfirmed(suggested, 'senior_em', T2);
    expect(role.level).toMatchObject({ id: 'senior_em', status: 'confirmed', setBy: 'ai', evidence: answer.evidence, confidence: 'high', confirmedAt: T2 });
    expect(events).toEqual([{ at: T2, kind: 'level-confirmed', level: 'senior_em', by: 'ai' }]);
  });

  it('records another level as your choice and keeps the evidence for reference', () => {
    const suggested = withSuggestion(makeRole(), answer, T1, null).role;
    const { role, events } = withConfirmed(suggested, 'director', T2);
    expect(role.level).toMatchObject({ id: 'director', status: 'confirmed', setBy: 'you', evidence: answer.evidence, confirmedAt: T2 });
    expect(events[0]).toMatchObject({ by: 'you' });
  });

  it('sets a level by hand without evidence when nothing was suggested', () => {
    const { role } = withConfirmed(makeRole(), 'em', T1);
    expect(role.level).toEqual({ id: 'em', status: 'confirmed', setBy: 'you', confidence: null, rationale: null, evidence: [], forLevelName: null, at: T1, confirmedAt: T1 });
  });

  it('resolves a pending suggestion beside a confirmed level and clears it', () => {
    const confirmed = withConfirmed(makeRole(), 'em', T1).role;
    const pending = withSuggestion(confirmed, answer, T2, null).role;
    expect(withConfirmed(pending, 'senior_em', T2).role).toMatchObject({ level: { id: 'senior_em', setBy: 'ai' }, suggestion: null });
    expect(withConfirmed(pending, 'em', T2).role).toMatchObject({ level: { id: 'em', setBy: 'you' }, suggestion: null });
  });

  it('keeps the confirmed level unchanged when you keep it over a pending suggestion', () => {
    const suggested = withSuggestion(makeRole(), answer, T1, null).role;
    const confirmed = withConfirmed(suggested, 'senior_em', T1).role;
    const pending = withSuggestion(confirmed, { ...answer, level: 'director' }, T2, null).role;
    expect(withConfirmed(pending, 'senior_em', T2)).toEqual({ role: { ...confirmed, suggestion: null }, events: [{ at: T2, kind: 'level-confirmed', level: 'senior_em', by: 'ai' }] });
  });
});

describe('withEdit', () => {
  const input = { company: 'Acme', title: 'Engineering Manager', track: 'em' as const };

  it('lists the changed fields and keeps level, created and archived', () => {
    const before = withConfirmed(makeRole({ archived: true }), 'em', T1).role;
    const { role, events } = withEdit(before, { ...input, title: 'Senior EM', rounds: [{ name: 'Screen', done: false }] }, T2);
    expect(role).toMatchObject({ title: 'Senior EM', rounds: [{ name: 'Screen', date: null, done: false }], level: before.level, created: before.created, archived: true });
    expect(events).toEqual([{ at: T2, kind: 'edited', fields: ['title', 'rounds'] }]);
  });

  it('records a stage change as a stage event and writes no event when nothing changed', () => {
    expect(withEdit(makeRole(), { ...input, stage: 'applied' }, T2).events).toEqual([{ at: T2, kind: 'stage', from: 'researching', to: 'applied' }]);
    expect(withEdit(makeRole(), input, T2).events).toEqual([]);
  });

  it('drops the level and suggestion when the track changes', () => {
    const before = withSuggestion(withConfirmed(makeRole(), 'em', T1).role, answer, T1, null).role;
    expect(withEdit(before, { ...input, track: 'ic' }, T2).role).toMatchObject({ track: 'ic', level: null, suggestion: null });
  });
});

describe('isStale', () => {
  it('is true when the pending candidate was made for another level name', () => {
    const suggested = withSuggestion(makeRole({ levelName: 'M2' }), answer, T1, 'M2').role;
    expect(isStale(suggested)).toBe(false);
    expect(isStale({ ...suggested, levelName: 'M3' })).toBe(true);
    expect(isStale(withConfirmed(suggested, 'senior_em', T2).role)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { applyRule, type RoleSuggestion, undoRule } from './rules.ts';
import { makeRole } from './testing.ts';

const AT = '2026-12-21T10:00:00.000Z';
const VIA = 'Re: Phone screen';
const base = { id: 's1', quote: 'q', state: 'pending', change: null, collection: null } as const;
const s = (fields: Record<string, unknown> & { kind: RoleSuggestion['kind'] }) => ({ ...base, ...fields }) as unknown as RoleSuggestion;

describe('applyRule', () => {
  it('moves the stage and records a stage event from the inbox', () => {
    const applied = applyRule(s({ kind: 'stage', stage: 'screening' }), makeRole(), AT, VIA);
    expect(applied.change.role.stage).toBe('screening');
    expect(applied.change.events).toEqual([{ at: AT, kind: 'stage', from: 'applied', to: 'screening', via: VIA }]);
    expect(applied).toMatchObject({ summary: 'Moved Larkspur Systems to Screening', before: 'applied', after: 'screening' });
  });

  it('refuses a stage the role is already in', () => {
    expect(() => applyRule(s({ kind: 'stage', stage: 'applied' }), makeRole(), AT, VIA)).toThrow(expect.objectContaining({ code: 'no_change' }));
  });

  it('adds a round, or sets the date of the round with the same name', () => {
    const added = applyRule(s({ kind: 'round', name: 'Phone screen', date: '2027-01-06' }), makeRole(), AT, VIA);
    expect(added.change.role.rounds).toEqual([{ name: 'Phone screen', date: '2027-01-06', done: false }]);
    expect(added).toMatchObject({ summary: 'Round added: Phone screen, 2027-01-06', before: null, after: { name: 'Phone screen', date: '2027-01-06', done: false } });
    expect(added.change.events).toEqual([{ at: AT, kind: 'applied', text: 'Round added: Phone screen, 2027-01-06', via: VIA }]);
    const role = makeRole({ rounds: [{ name: 'Onsite', date: null, done: false }, { name: 'phone screen', date: null, done: false }] });
    const updated = applyRule(s({ kind: 'round', name: 'Phone screen', date: '2027-01-06' }), role, AT, VIA);
    expect(updated.change.role.rounds).toEqual([{ name: 'Onsite', date: null, done: false }, { name: 'phone screen', date: '2027-01-06', done: false }]);
    expect(updated).toMatchObject({ summary: 'Round updated: phone screen, 2027-01-06', before: { name: 'phone screen', date: null, done: false } });
    expect(() => applyRule(s({ kind: 'round', name: 'Onsite', date: null }), role, AT, VIA)).toThrow(expect.objectContaining({ code: 'no_change' }));
  });

  it('adds a contact, or fills in what the one with the same name is missing', () => {
    const added = applyRule(s({ kind: 'contact', name: 'Dana Ruiz', relation: 'Recruiter', email: null }), makeRole(), AT, VIA);
    expect(added.change.role.contacts).toEqual([{ name: 'Dana Ruiz', relation: 'Recruiter', email: null }]);
    expect(added.summary).toBe('Contact added: Dana Ruiz (Recruiter)');
    const role = makeRole({ contacts: [{ name: 'Dana Ruiz', relation: 'Recruiter', email: null }] });
    const filled = applyRule(s({ kind: 'contact', name: 'dana ruiz', relation: 'Sourcer', email: 'dana@example.com' }), role, AT, VIA);
    expect(filled.change.role.contacts).toEqual([{ name: 'Dana Ruiz', relation: 'Recruiter', email: 'dana@example.com' }]);
    expect(filled.summary).toBe('Contact updated: Dana Ruiz (Recruiter)');
    expect(() => applyRule(s({ kind: 'contact', name: 'Dana Ruiz', relation: null, email: null }), role, AT, VIA)).toThrow(expect.objectContaining({ code: 'no_change' }));
  });

  it('sets their level name, and adds a note', () => {
    const level = applyRule(s({ kind: 'level-name', levelName: 'M2' }), makeRole(), AT, VIA);
    expect(level).toMatchObject({ summary: 'Their level name set to M2', before: null, after: 'M2' });
    expect(level.change.role.levelName).toBe('M2');
    expect(() => applyRule(s({ kind: 'level-name', levelName: 'M2' }), makeRole({ levelName: 'M2' }), AT, VIA)).toThrow(expect.objectContaining({ code: 'no_change' }));
    const note = applyRule(s({ kind: 'note', text: 'HM cares about on-call health.' }), makeRole(), AT, VIA);
    expect(note.change.events).toEqual([{ at: AT, kind: 'note', text: 'HM cares about on-call health.', via: VIA }]);
    expect(note).toMatchObject({ summary: 'Note added: HM cares about on-call health.', after: 'HM cares about on-call health.' });
  });

  it('refuses a round past the role limit', () => {
    const rounds = Array.from({ length: 20 }, (_, i) => ({ name: `R${i}`, date: null, done: false }));
    expect(() => applyRule(s({ kind: 'round', name: 'One more', date: null }), makeRole({ rounds }), AT, VIA)).toThrow(expect.objectContaining({ code: 'validation_failed' }));
  });
});

describe('undoRule', () => {
  const line = (type: RoleSuggestion['kind'], before: unknown, after: unknown) => ({ id: 'c1', at: AT, item: 'i', suggestion: 's1', role: 'larkspur', type, summary: 'The change', before, after });

  it('moves the stage back when it is still the applied one, else refuses', () => {
    const undone = undoRule(line('stage', 'applied', 'screening'), makeRole({ stage: 'screening' }), AT, VIA);
    expect(undone.role.stage).toBe('applied');
    expect(undone.events).toEqual([{ at: AT, kind: 'undone', text: 'Undid: The change', via: VIA }]);
    expect(() => undoRule(line('stage', 'applied', 'screening'), makeRole({ stage: 'interviewing' }), AT, VIA)).toThrow(expect.objectContaining({ code: 'changed_since' }));
  });

  it('removes an added round or restores the previous one, only while unchanged', () => {
    const after = { name: 'Phone screen', date: '2027-01-06', done: false };
    expect(undoRule(line('round', null, after), makeRole({ rounds: [after] }), AT, VIA).role.rounds).toEqual([]);
    const before = { name: 'Phone screen', date: null, done: false };
    expect(undoRule(line('round', before, after), makeRole({ rounds: [after] }), AT, VIA).role.rounds).toEqual([before]);
    expect(() => undoRule(line('round', null, after), makeRole({ rounds: [{ ...after, done: true }] }), AT, VIA)).toThrow(expect.objectContaining({ code: 'changed_since' }));
  });

  it('removes an added contact or restores it, only while unchanged', () => {
    const after = { name: 'Dana Ruiz', relation: 'Recruiter', email: null };
    expect(undoRule(line('contact', null, after), makeRole({ contacts: [after] }), AT, VIA).role.contacts).toEqual([]);
    expect(() => undoRule(line('contact', null, after), makeRole(), AT, VIA)).toThrow(expect.objectContaining({ code: 'changed_since' }));
  });

  it('restores the level name, and only records the undo of a note', () => {
    expect(undoRule(line('level-name', null, 'M2'), makeRole({ levelName: 'M2' }), AT, VIA).role.levelName).toBeNull();
    expect(() => undoRule(line('level-name', null, 'M2'), makeRole({ levelName: 'M3' }), AT, VIA)).toThrow(expect.objectContaining({ code: 'changed_since' }));
    const note = undoRule(line('note', null, 'A note'), makeRole(), AT, VIA);
    expect(note.role).toEqual(makeRole());
    expect(note.events).toEqual([{ at: AT, kind: 'undone', text: 'Undid: The change', via: VIA }]);
  });
});

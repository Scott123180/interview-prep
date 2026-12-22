import { describe, expect, it } from 'vitest';
import { greeting, inboxLine, lastLine, longDate, rolesLine } from './format.ts';

describe('Today wording', () => {
  it('greets by the time of day and names the date', () => {
    expect([greeting(6), greeting(12), greeting(17), greeting(18)]).toEqual(['Good morning', 'Good afternoon', 'Good afternoon', 'Good evening']);
    expect(longDate('2026-12-22')).toBe('Tuesday, Dec 22');
  });

  it('counts the active roles and names the next event', () => {
    expect(rolesLine({ active: 0, next: null })).toBe('No active roles yet.');
    expect(rolesLine({ active: 1, next: null })).toBe('1 active role');
    expect(rolesLine({ active: 3, next: { slug: 'k', company: 'Kestrel Health', name: 'Recruiter screen', date: '2026-12-23' } })).toBe('3 active roles · next: Kestrel Health · Recruiter screen, Dec 23');
  });

  it('describes the last session and the inbox', () => {
    expect(lastLine({ id: 's', startedAt: '2026-12-18T12:00:00.000Z', type: 'Behavioral', signal: 'lean-hire', graded: true })).toBe('Behavioral · Dec 18 · Lean hire');
    expect(lastLine({ id: 's', startedAt: '2026-12-18T12:00:00.000Z', type: 'Behavioral', signal: null, graded: false })).toBe('Behavioral · Dec 18 · Not graded yet');
    expect([inboxLine(0), inboxLine(2)]).toEqual(['Nothing new in your inbox.', '2 new in your inbox']);
  });
});

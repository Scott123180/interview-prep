import type { Scale } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { localDay, nextDate, toSummary, trackOf } from './summary.ts';
import { makeRole } from './testing.ts';

const scale: Scale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'em', name: 'EM', summary: 'One team' }, { id: 'senior_em', name: 'Senior EM', summary: 'Teams' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'staff', name: 'Staff', summary: 'Area' }] },
  },
};
const AT = '2026-12-18T10:00:00.000Z';
const mapping = { id: 'senior_em', status: 'confirmed' as const, setBy: 'ai' as const, confidence: 'high' as const, rationale: null, evidence: [], forLevelName: null, at: AT, confirmedAt: AT };

describe('nextDate', () => {
  it('prefers the date set by hand', () => {
    const role = makeRole({ next: { date: '2027-01-14', label: 'Onsite' }, rounds: [{ name: 'Screen', date: '2026-12-23', done: false }] });
    expect(nextDate(role, '2026-12-21')).toEqual({ date: '2027-01-14', label: 'Onsite' });
  });

  it('else takes the earliest round not done on or after today', () => {
    const rounds = [
      { name: 'Past', date: '2026-12-01', done: false },
      { name: 'Done', date: '2026-12-22', done: true },
      { name: 'Later', date: '2027-01-10', done: false },
      { name: 'Today', date: '2026-12-21', done: false },
      { name: 'Undated', date: null, done: false },
    ];
    expect(nextDate(makeRole({ rounds }), '2026-12-21')).toEqual({ date: '2026-12-21', label: 'Today' });
    expect(nextDate(makeRole(), '2026-12-21')).toBeNull();
  });
});

describe('toSummary', () => {
  it('names the level from the scale, with its status and the pending flag', () => {
    const role = makeRole({ levelName: 'M2', level: mapping, suggestion: { id: 'em', confidence: 'low', rationale: 'x', evidence: [], forLevelName: 'M2', at: AT } });
    expect(toSummary(role, scale, '2026-12-21')).toMatchObject({ slug: 'acme-em', levelName: 'M2', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' }, pending: true });
  });

  it('gives a null name for a level id the scale no longer has', () => {
    expect(toSummary(makeRole({ level: { ...mapping, id: 'gone' } }), scale, '2026-12-21').level).toEqual({ id: 'gone', name: null, status: 'confirmed' });
    expect(toSummary(makeRole(), scale, '2026-12-21')).toMatchObject({ level: null, pending: false });
  });
});

describe('trackOf and localDay', () => {
  it('gives the track with its id and levels', () => {
    expect(trackOf(scale, 'ic')).toEqual({ id: 'ic', name: 'Individual contributor', levels: [{ id: 'staff', name: 'Staff', summary: 'Area' }] });
  });

  it('formats a local day', () => {
    expect(localDay(new Date(2026, 11, 5, 23, 30).getTime())).toBe('2026-12-05');
  });
});

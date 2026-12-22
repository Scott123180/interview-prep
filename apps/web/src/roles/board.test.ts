import { describe, expect, it } from 'vitest';
import { countsOf, lanesOf } from './board.ts';
import { summary } from './fixtures.ts';

describe('lanesOf', () => {
  it('gives the six stages in order with their active roles, by next date then company', () => {
    const roles = [
      summary({ slug: 'b', company: 'Beta', stage: 'applied' }),
      summary({ slug: 'a', company: 'Alpha', stage: 'applied' }),
      summary({ slug: 'c', company: 'Gamma', stage: 'applied', next: { date: '2027-01-02', label: 'Screen' } }),
      summary({ slug: 'd', company: 'Delta', stage: 'closed' }),
      summary({ slug: 'e', company: 'Archived', stage: 'applied', archived: true }),
    ];
    const lanes = lanesOf(roles);
    expect(lanes.map((l) => l.label)).toEqual(['Researching', 'Applied', 'Screening', 'Interviewing', 'Offer', 'Closed']);
    expect(lanes[1]!.roles.map((r) => r.slug)).toEqual(['c', 'a', 'b']);
    expect(lanes[5]!.roles.map((r) => r.slug)).toEqual(['d']);
  });
});

describe('countsOf', () => {
  it('counts active, closed and archived roles', () => {
    const roles = [summary({ stage: 'applied' }), summary({ stage: 'closed' }), summary({ archived: true }), summary({ stage: 'offer' })];
    expect(countsOf(roles)).toEqual({ active: 2, closed: 1, archived: 1 });
  });
});

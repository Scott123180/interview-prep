import { describe, expect, it } from 'vitest';
import { PicksFileSchema, PicksViewSchema, TodayViewSchema } from './picks.ts';
import { ON_TRACK_SCHEDULE } from './schedule.ts';

const pick = { key: 'item:i2', title: 'Pitch run', score: 92, parts: { base: 50, round: 42 }, reasons: ['The screen is tomorrow.'] };
const file = { day: '2026-12-22', generated_at: '2026-12-22T08:00:00.000Z', basis: '0123456789abcdef', wording: 'coach', ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' }, picks: [pick] };
const paths = (value: unknown) => PicksFileSchema.safeParse(value).error?.issues.map((i) => i.path.join('.'));

describe('PicksFileSchema', () => {
  it('reads a worded file and defaults the set-aside list', () => {
    expect(PicksFileSchema.parse(file)).toMatchObject({ day: '2026-12-22', not_today: [], wording: 'coach', picks: [pick] });
  });

  it('reads a file holding only the day and set-aside keys', () => {
    expect(PicksFileSchema.parse({ day: '2026-12-22', not_today: ['item:i2'] })).toMatchObject({ picks: [], not_today: ['item:i2'] });
  });

  it('names the field of a bad basis, wording, day or failure', () => {
    expect(paths({ ...file, basis: 'xyz' })).toEqual(['basis']);
    expect(paths({ ...file, wording: 'ai' })).toEqual(['wording']);
    expect(paths({ ...file, day: '22 Dec' })).toEqual(['day']);
    expect(paths({ ...file, failure: 'x'.repeat(301) })).toEqual(['failure']);
  });

  it('keeps 1-3 reasons of at most 160 characters and at most 3 picks', () => {
    expect(paths({ ...file, picks: [{ ...pick, reasons: [] }] })).toEqual(['picks.0.reasons']);
    expect(paths({ ...file, picks: [{ ...pick, reasons: ['x'.repeat(161)] }] })).toEqual(['picks.0.reasons.0']);
    expect(paths({ ...file, picks: [pick, pick, pick, pick] })).toEqual(['picks']);
    expect(paths({ ...file, picks: [{ ...pick, parts: { luck: 3 } }] })).toEqual(['picks.0.parts']);
  });
});

const view = {
  key: 'item:i2', source: 'plan', title: 'Pitch run', facts: 'Mock · 30 min', forRole: { slug: 'kestrel', name: 'Kestrel Health' }, counts: ['Foundation'],
  fromPlan: true, round: { name: 'Recruiter screen', date: '2026-12-23' }, reasons: ['Tomorrow.'], practice: { role: 'kestrel', round: 'Recruiter screen', type: 'behavioral' }, score: 92,
};

describe('API views', () => {
  it('parses a picks view', () => {
    const parsed = PicksViewSchema.parse({
      library: true, hasPlan: true, today: '2026-12-22', pick: view, alternates: [{ ...view, key: 'question:q1', source: 'question', forRole: null, fromPlan: false, round: null }],
      wording: 'pending', failure: null, generatedAt: null, setAside: 0, coach: { provider: 'fake', model: 'm', effort: 'medium' },
    });
    expect(parsed.alternates).toHaveLength(1);
  });

  it('parses a Today view', () => {
    const parsed = TodayViewSchema.parse({
      library: true, today: '2026-12-22',
      roles: { active: 2, next: { slug: 'kestrel', company: 'Kestrel Health', name: 'Recruiter screen', date: '2026-12-23' } },
      plan: { week: 1, ended: false, done: 1, planned: 4, plannedMinutes: 240, availableMinutes: 300, items: [{ id: 'i2', title: 'Pitch run', layer: 'kestrel', layerName: 'Kestrel Health', kind: 'mock', minutes: 30, status: 'todo' }], schedule: ON_TRACK_SCHEDULE },
      upcoming: [{ slug: 'kestrel', company: 'Kestrel Health', title: 'Staff SWE', name: 'Recruiter screen', date: '2026-12-23', days: 1, readiness: null }],
      lastSession: { id: 's1', startedAt: '2026-12-21T10:00:00.000Z', type: 'Behavioral', signal: 'lean-hire', graded: true },
      inbox: { new: 2 }, unconfirmed: [{ slug: 'ferrous', company: 'Ferrous Pay' }], readiness: [], coach: { checkInDue: true },
    });
    expect(parsed.plan?.items[0]?.layerName).toBe('Kestrel Health');
    expect(parsed.coach.checkInDue).toBe(true);
  });
});

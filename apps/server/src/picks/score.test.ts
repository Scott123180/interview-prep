import { describe, expect, it } from 'vitest';
import { candidatesOf } from './candidates.ts';
import { partsOf, rank, scoreContext } from './score.ts';
import { context, fact, item, planBody, roleRounds, row } from './testing.ts';

/** The parts of the single candidate of a context. */
function partsFor(ctx: ReturnType<typeof context>) {
  const [candidate] = candidatesOf(ctx);
  return partsOf(candidate!, scoreContext(ctx), ctx);
}

const onlyItem = (extra: Parameters<typeof item>[1] = {}) => context({ plan: planBody([item('i1', { layer: 'kestrel', ...extra })]) });

describe('score parts', () => {
  it('gives a plan item its base and the day part: today 15, overdue 10, no day 5, later 0', () => {
    expect(partsFor(onlyItem({ day: 'tue' }))).toEqual({ base: 50, day: 15 });
    expect(partsFor(onlyItem({ day: 'mon' }))).toEqual({ base: 50, day: 10 });
    expect(partsFor(onlyItem({ day: null }))).toEqual({ base: 50, day: 5 });
    expect(partsFor(onlyItem({ day: 'sat' }))).toEqual({ base: 50 });
  });

  it('adds (15 − days) × 3 for a round within 14 days', () => {
    const at = (date: string) => context({ roles: [roleRounds('kestrel', [{ name: 'Values chat', date, done: false }])] });
    expect(partsFor(at('2026-12-22'))).toMatchObject({ base: 40, round: 45 });
    expect(partsFor(at('2026-12-23'))).toMatchObject({ round: 42 });
    expect(partsFor(at('2027-01-05'))).toMatchObject({ round: 3 });
  });

  it('adds the weakest readiness label of the candidate’s rows: needs work 12, not measured 8, almost 6, on track 0', () => {
    const withRows = (...labels: Parameters<typeof row>[0][]) => context({ plan: planBody([item('i1', { layer: 'kestrel', day: 'sat' })], { readiness: labels.map((l) => row({ layer: 'kestrel', ...l })) }) });
    expect(partsFor(withRows({ label: 'needs-work' }, { label: 'on-track' }))).toEqual({ base: 50, readiness: 12 });
    expect(partsFor(withRows({ label: 'not-measured' }))).toEqual({ base: 50, readiness: 8 });
    expect(partsFor(withRows({ label: 'almost' }))).toEqual({ base: 50, readiness: 6 });
    expect(partsFor(withRows({ label: 'needs-work', category: 'coding' }))).toEqual({ base: 50 });
    expect(partsFor(withRows({ label: 'needs-work', layer: 'northwind' }))).toEqual({ base: 50 });
  });

  it('adds (3 − score) × 10 for a weak dimension', () => {
    const weak = (score: number) => context({ facts: [fact('s1', { score: 2, dimensions: [{ id: 'clarity', name: 'Clarity', score }] })], catalog: { categories: [{ id: 'people-management', name: 'People management' }], questions: [] } });
    expect(partsFor(weak(1))).toEqual({ base: 30, dimension: 20, variety: -10 });
    expect(partsFor(weak(2))).toEqual({ base: 30, dimension: 10, variety: -10 });
  });

  it('adds the foundation balance while the foundation’s share of done minutes is under the floor', () => {
    const plan = (done: Parameters<typeof item>[1][]) => planBody([item('i1', { day: 'sat' }), ...done.map((d, n) => item(`d${n}`, { status: 'done', ...d }))]);
    const balance = (done: Parameters<typeof item>[1][]) => partsFor(context({ plan: plan(done) })).balance;
    expect(balance([])).toBe(15);
    expect(balance([{ layer: 'kestrel', minutes: 90 }, { layer: 'foundation', minutes: 20 }])).toBe(15);
    expect(balance([{ layer: 'kestrel', minutes: 60 }, { layer: 'kestrel', also: ['foundation'], minutes: 15 }])).toBe(15);
    expect(balance([{ layer: 'kestrel', minutes: 60 }, { layer: 'foundation', minutes: 20 }])).toBeUndefined();
  });

  it('takes 10 off when the type matches the newest finished session', () => {
    const facts = [fact('old', { type: 'behavioral', started: '2026-12-19T10:00:00.000Z' }), fact('new', { type: 'behavioral', started: '2026-12-21T10:00:00.000Z' }), fact('running', { type: 'open-ended', status: 'active', started: '2026-12-22T09:00:00.000Z' })];
    expect(partsFor({ ...onlyItem({ day: 'sat' }), facts })).toEqual({ base: 50, variety: -10 });
  });
});

describe('rank', () => {
  it('lets today’s plan item win over an ordinary one', () => {
    const ctx = context({ plan: planBody([item('i1', { layer: 'kestrel', day: 'sat' }), item('i2', { layer: 'kestrel', day: 'tue', category: 'open-ended' })]) });
    expect(rank(ctx).map((r) => [r.key, r.score])).toEqual([['item:i2', 65], ['item:i1', 50]]);
  });

  it('lets an unplanned round tomorrow beat an ordinary plan item', () => {
    const ctx = context({ plan: planBody([item('i1', { day: 'tue' })]), roles: [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-23', done: false }])] });
    expect(rank(ctx).map((r) => r.key)).toEqual(['round:kestrel:Recruiter screen', 'item:i1']);
  });

  it('breaks ties by source, then key', () => {
    const ctx = context({ plan: planBody([item('i2', { layer: 'kestrel', day: 'sat' }), item('i1', { layer: 'kestrel', day: 'sat', category: 'open-ended' })]) });
    expect(rank(ctx).map((r) => r.key)).toEqual(['item:i1', 'item:i2']);
  });

  it('merges candidates with the same practice, keeping the higher score and both reasons', () => {
    const facts = [fact('s1', { type: 'people-management', score: 2, dimensions: [{ id: 'clarity', name: 'Clarity', score: 2 }] })];
    const plan = planBody([item('i1', { category: 'people-management', day: 'tue' })], { readiness: [row({ category: 'behavioral', label: 'on-track' })] });
    const ranked = rank(context({ plan, facts, catalog: { categories: [{ id: 'people-management', name: 'People management' }], questions: [] } }));
    const [merged] = ranked;
    expect(ranked.map((r) => r.key)).toEqual(['item:i1']);
    expect(merged!.reasons).toHaveLength(3);
    expect(merged!.reasons.join(' ')).toContain('Clarity scored 2 of 5');
  });

  it('offers only other candidates once every plan item is done', () => {
    const plan = planBody([item('i1', { status: 'done' })], { readiness: [row({ label: 'needs-work' })] });
    expect(rank(context({ plan })).map((r) => r.source)).toEqual(['question']);
  });

  it('is empty without anything to practice', () => {
    expect(rank(context())).toEqual([]);
  });
});

describe('story parts (019, D-311)', () => {
  const ranked = (stories: { slug: string; title: string; lastRehearsed: string | null }[], gaps: { id: string; name: string }[] = []) => rank(context({ roles: [], stories: { stories, gaps } }));

  it('scores a never-rehearsed story 25 + 10, and a stale one by its age, capped at 10', () => {
    expect(ranked([{ slug: 'a', title: 'A', lastRehearsed: null }])[0]).toMatchObject({ parts: { base: 25, stale: 10 }, score: 35, reasons: ['You haven’t rehearsed this story yet.'] });
    expect(ranked([{ slug: 'a', title: 'A', lastRehearsed: '2026-12-08' }])[0]).toMatchObject({ parts: { base: 25, stale: 5 }, reasons: ['You last rehearsed this story 14 days ago.'] });
    expect(ranked([{ slug: 'a', title: 'A', lastRehearsed: '2026-11-30' }])[0]!.parts.stale).toBe(7);
    expect(ranked([{ slug: 'a', title: 'A', lastRehearsed: '2026-01-01' }])[0]!.parts.stale).toBe(10);
  });

  it('scores a coverage gap 25 + 8, below a plan item', () => {
    const list = rank(context({ plan: planBody([item('i1', { category: 'behavioral' })]), stories: { stories: [], gaps: [{ id: 'conflict', name: 'Conflict' }] } }));
    expect(list.map((r) => [r.key, r.score])).toEqual([['item:i1', expect.any(Number)], ['gap:conflict', 33]]);
    expect(list[1]!.reasons).toEqual(['Gap in your story coverage: no story shows Conflict yet.']);
  });
});

import { describe, expect, it } from 'vitest';
import { candidatesOf } from './candidates.ts';
import { context, fact, item, layer, planBody, roleRounds, row, week } from './testing.ts';

const keys = (ctx: Parameters<typeof candidatesOf>[0]) => candidatesOf(ctx).map((c) => c.key);

describe('plan item candidates', () => {
  it('takes this week’s to-do items with a question or a practicable type', () => {
    const plan = planBody([
      item('i1', { category: 'behavioral' }),
      item('i2', { status: 'done' }),
      item('i3', { status: 'skipped' }),
      item('i4', { kind: 'story', category: null }),
      item('i5', { category: 'coding' }),
      item('i6', { category: null, question: 'coding-compress-runs' }),
      item('i7', { category: null, question: 'behavioral-conflict' }),
    ]);
    // Coding is practicable since 021, so its to-do item counts.
    expect(keys(context({ plan }))).toEqual(['item:i1', 'item:i5', 'item:i7']);
  });

  it('starts a story item at its story, else at the story bank, as the plan links do (019, D-310)', () => {
    const plan = planBody([item('s1', { kind: 'story', story: 'platform-reorg' }), item('s2', { kind: 'story' })]);
    expect(candidatesOf(context({ plan })).filter((c) => c.source === 'plan').map((c) => c.start)).toEqual(['/story-bank/platform-reorg', '/story-bank']);
  });

  it('skips other weeks, and every item when no week is current', () => {
    const plan = planBody([], { weeks: [week(1, []), week(2, [item('i9')], { current: false })] });
    expect(keys(context({ plan }))).toEqual([]);
    expect(keys(context({ plan: planBody([item('i1')], { currentWeek: null, weeks: [week(1, [item('i1')], { current: false })] }) }))).toEqual([]);
  });

  it('keeps role items only while the role is active, prefilled for the role and round', () => {
    const plan = planBody([item('i1', { layer: 'kestrel', round: 'Recruiter screen', question: 'behavioral-conflict' }), item('i2', { layer: 'northwind' })], {
      layers: [layer('foundation'), layer('kestrel'), layer('northwind', { roleState: 'closed' })],
    });
    const ctx = context({ plan, roles: [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-23', done: false }])] });
    const [candidate, ...rest] = candidatesOf(ctx);
    expect(rest.filter((c) => c.source === 'plan')).toEqual([]);
    expect(candidate).toMatchObject({ key: 'item:i1', source: 'plan', layer: 'kestrel', type: 'behavioral', planItem: 'i1', round: { name: 'Recruiter screen', date: '2026-12-23' } });
    expect(candidate!.practice).toEqual({ role: 'kestrel', round: 'Recruiter screen', question: 'behavioral-conflict' });
  });
});

describe('round candidates', () => {
  const rounds = (list: { name: string; date: string | null; done?: boolean }[]) => [roleRounds('kestrel', list.map((r) => ({ done: false, ...r })))];

  it('offers dated rounds of active roles from today to 14 days ahead', () => {
    const ctx = context({ roles: rounds([{ name: 'Recruiter screen', date: '2026-12-23' }, { name: 'Onsite', date: '2027-01-05' }, { name: 'Final', date: '2027-01-06' }, { name: 'Past', date: '2026-12-21' }, { name: 'Chat', date: null }]) });
    expect(keys(ctx)).toEqual(['round:kestrel:Recruiter screen', 'round:kestrel:Onsite']);
    expect(candidatesOf(ctx)[0]).toMatchObject({ title: 'Practice for Kestrel Health: Recruiter screen', kind: 'mock', type: 'open-ended', practice: { role: 'kestrel', round: 'Recruiter screen' } });
  });

  it('leaves out done rounds and rounds a to-do plan item covers; coding rounds count since 021', () => {
    const plan = planBody([item('i1', { layer: 'kestrel', round: 'Onsite' })]);
    const ctx = context({ plan, roles: rounds([{ name: 'Onsite', date: '2026-12-24' }, { name: 'Coding', date: '2026-12-24' }, { name: 'Screen', date: '2026-12-24', done: true }]) });
    expect(keys(ctx)).toEqual(['item:i1', 'round:kestrel:Coding']);
  });
});

describe('weak dimension candidates', () => {
  const dims = (specifics: number) => [{ id: 'specifics', name: 'Specifics', score: specifics }, { id: 'structure', name: 'Structure', score: 4 }];

  it('offers a drill per weak dimension of the latest score, for the session’s type and active role', () => {
    const facts = [
      fact('old', { day: '2026-12-01', started: '2026-12-01T10:00:00.000Z', type: 'behavioral', score: 2, dimensions: dims(1) }),
      fact('new', { day: '2026-12-20', started: '2026-12-20T10:00:00.000Z', type: 'behavioral', role: 'kestrel', score: 3, dimensions: dims(2) }),
    ];
    const [candidate, ...rest] = candidatesOf(context({ facts }));
    expect(rest.map((c) => c.source)).toEqual(['question']);
    expect(candidate).toMatchObject({ key: 'dimension:behavioral:specifics', title: 'Behavioral drill: Specifics', layer: 'kestrel', dimension: { name: 'Specifics', score: 2, day: '2026-12-20' } });
    expect(candidate!.practice).toEqual({ role: 'kestrel', round: '', type: 'behavioral' });
  });

  it('ignores feedback older than 30 days, beyond the newest 5 graded, or of a score above 2 (coding counts since 021)', () => {
    const graded = (id: string, day: string, extra = {}) => fact(id, { day, started: `${day}T10:00:00.000Z`, score: 3, dimensions: [{ id: `d-${id}`, name: id, score: 1 }], ...extra });
    const facts = [
      graded('old', '2026-11-21'), graded('six', '2026-12-10'), graded('a', '2026-12-15'), graded('b', '2026-12-16'), graded('c', '2026-12-17'), graded('d', '2026-12-18'),
      graded('e', '2026-12-19', { type: 'coding' }), fact('ok', { score: 4, dimensions: [{ id: 'x', name: 'X', score: 3 }] }),
    ];
    const dimensionKeys = keys(context({ facts })).filter((k) => k.startsWith('dimension:'));
    expect(dimensionKeys).toEqual(['dimension:coding:d-e', 'dimension:people-management:d-d', 'dimension:people-management:d-c', 'dimension:people-management:d-b']);
  });
});

describe('never-practiced question candidates', () => {
  it('offers the first never-practiced question of each weak category', () => {
    const plan = planBody([], { readiness: [row({ category: 'behavioral', label: 'needs-work' }), row({ category: 'people-management', label: 'on-track' }), row({ category: 'coding', label: 'needs-work' })] });
    const facts = [fact('s1', { questions: ['behavioral-conflict'] })];
    expect(keys(context({ plan, facts }))).toEqual(['question:behavioral-led-incident']);
  });

  it('counts a category with a weak dimension as weak', () => {
    const facts = [fact('s1', { type: 'people-management', score: 2, dimensions: [{ id: 'clarity', name: 'Clarity', score: 2 }] })];
    expect(keys(context({ facts }))).toContain('question:people-underperformer');
  });
});

describe('story candidates (019, D-311)', () => {
  const story = (slug: string, lastRehearsed: string | null) => ({ slug, title: slug.toUpperCase(), lastRehearsed });

  it('offers the stalest story: never rehearsed first, else 14+ days ago, opening the story', () => {
    const fresh = context({ stories: { stories: [story('a', '2026-12-20'), story('b', '2026-12-01'), story('c', '2026-11-20')], gaps: [] } });
    expect(candidatesOf(fresh)).toEqual([expect.objectContaining({ key: 'story:c', source: 'story', kind: 'story', title: 'Rehearse “C”', start: '/story-bank/c', story: { days: 32 }, practice: { story: 'c' } })]);
    const never = context({ stories: { stories: [story('a', '2026-11-01'), story('b', null)], gaps: [] } });
    expect(keys(never)).toEqual(['story:b']);
    expect(keys(context({ stories: { stories: [story('a', '2026-12-10')], gaps: [] } }))).toEqual([]);
  });

  it('offers the first coverage gap, opening a new story for that competency', () => {
    const ctx = context({ stories: { stories: [], gaps: [{ id: 'growth-mentoring', name: 'Growth & mentoring' }, { id: 'conflict', name: 'Conflict' }] } });
    expect(candidatesOf(ctx)).toEqual([expect.objectContaining({ key: 'gap:growth-mentoring', title: 'Write a story for Growth & mentoring', start: '/story-bank/new?competency=growth-mentoring', story: { gap: 'Growth & mentoring' } })]);
  });

  it('offers nothing without a story bank', () => {
    expect(keys(context())).toEqual([]);
  });
});

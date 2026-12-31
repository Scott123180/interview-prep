import type { DeliveryMetrics, ReadinessView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import type { SessionFact } from '../history/index.ts';
import { fact } from '../plan/testing.ts';
import { deliveryTrend, soloTrend, startTrend, trendsOf, typeTrends, weakestItems, windowsOf } from './compute.ts';

const TODAY = '2026-12-30';
const CATEGORIES = [
  { id: 'behavioral', name: 'Behavioral' },
  { id: 'people-management', name: 'People management' },
  { id: 'system-design', name: 'System design' },
];

const graded = (id: string, day: string, score: number, extra: Partial<SessionFact> = {}) => fact(id, { day, started: `${day}T10:00:00.000Z`, score, ...extra });
const dims = (...scores: [string, string, number][]) => scores.map(([id, name, score]) => ({ id, name, score }));
const voice = (seconds: number, words: number, fillers: number): DeliveryMetrics => ({ seconds, words, wpm: 0, fillers: { total: fillers, counts: {} }, pauses: { count: 0, longest: 0 } });
const readiness = (extra: Partial<ReadinessView>): ReadinessView => ({
  layer: 'foundation', layerName: 'Foundation', round: null, category: 'behavioral', categoryName: 'Behavioral', target: 3.5, mean: 3.5, sessions: 3, label: 'on-track', ...extra,
});

describe('windowsOf', () => {
  it('keeps today − 30 to today as current and the 30 days before as earlier', () => {
    const facts = [graded('a', '2026-11-30', 3), graded('b', '2026-11-29', 3), graded('c', '2026-10-31', 3), graded('d', '2026-10-30', 3), graded('e', '2026-12-31', 3)];
    const { current, earlier, from } = windowsOf(TODAY, facts);
    expect(from).toBe('2026-11-30');
    expect(current.map((f) => f.id)).toEqual(['a']);
    expect(earlier.map((f) => f.id)).toEqual(['b', 'c']);
  });

  it('leaves running sessions out', () => {
    expect(windowsOf(TODAY, [graded('a', TODAY, 3, { status: 'active' }), graded('b', TODAY, 3, { status: 'ended-early' })]).current.map((f) => f.id)).toEqual(['b']);
  });
});

describe('typeTrends', () => {
  it('averages each type’s session scores to one decimal, with the count', () => {
    const rows = typeTrends([graded('a', TODAY, 3), graded('b', TODAY, 3.5), graded('c', TODAY, 4), graded('d', TODAY, 2.33, { type: 'system-design' })], CATEGORIES, []);
    expect(rows).toEqual([
      { type: 'behavioral', name: 'Behavioral', mean: 3.5, sessions: 3, readiness: null },
      { type: 'system-design', name: 'System design', mean: 2.3, sessions: 1, readiness: null },
    ]);
  });

  it('skips ungraded sessions and orders by the taxonomy, then unknown types by id', () => {
    const rows = typeTrends([fact('u'), graded('z', TODAY, 3, { type: 'zeta' }), graded('y', TODAY, 3, { type: 'alpha' }), graded('p', TODAY, 3, { type: 'people-management' })], CATEGORIES, []);
    expect(rows.map((r) => [r.type, r.name])).toEqual([['people-management', 'People management'], ['alpha', 'alpha'], ['zeta', 'zeta']]);
  });

  it('carries the foundation readiness row without a round for the type', () => {
    const overall = readiness({ label: 'almost' });
    const rows = typeTrends([graded('a', TODAY, 3)], CATEGORIES, [readiness({ layer: 'northwind' }), readiness({ round: 'Onsite' }), overall]);
    expect(rows[0]!.readiness).toBe(overall);
  });
});

describe('weakestItems', () => {
  it('pools item scores across sessions and lists the three lowest, ties by name', () => {
    const current = [
      graded('a', TODAY, 3, { dimensions: dims(['specifics', 'Specifics', 2], ['structure', 'Structure', 4], ['concision', 'Concision', 3], ['depth', 'Depth', 3]) }),
      graded('b', TODAY, 3, { type: 'system-design', dimensions: dims(['specifics', 'Specifics', 3]) }),
    ];
    expect(weakestItems(current, []).map((i) => [i.id, i.mean])).toEqual([['specifics', 2.5], ['concision', 3], ['depth', 3]]);
  });

  it('names an item from the newest session', () => {
    const current = [graded('old', '2026-12-01', 3, { dimensions: dims(['x', 'Old name', 2]) }), graded('new', '2026-12-20', 3, { dimensions: dims(['x', 'New name', 2]) })];
    expect(weakestItems(current, [])[0]!.name).toBe('New name');
  });

  it('compares with the earlier window: up, down, flat, or nothing', () => {
    const current = [graded('a', TODAY, 3, { dimensions: dims(['up', 'Up', 2.4], ['down', 'Down', 2.5], ['flat', 'Flat', 2.9], ['new', 'New', 1]) })];
    const earlier = [graded('e', '2026-11-01', 3, { dimensions: dims(['up', 'Up', 1.9], ['down', 'Down', 3.1], ['flat', 'Flat', 3]) })];
    const items = weakestItems(current, earlier);
    expect(items).toEqual([
      { id: 'new', name: 'New', mean: 1, previous: null, change: null },
      { id: 'up', name: 'Up', mean: 2.4, previous: 1.9, change: 'up' },
      { id: 'down', name: 'Down', mean: 2.5, previous: 3.1, change: 'down' },
    ]);
    expect(weakestItems([graded('a', TODAY, 3, { dimensions: dims(['flat', 'Flat', 2.9]) })], earlier)[0]).toMatchObject({ previous: 3, change: 'steady' });
  });
});

describe('deliveryTrend', () => {
  it('is null without voice answers', () => {
    expect(deliveryTrend([graded('a', TODAY, 3)], [])).toBeNull();
  });

  it('sums the answers: fillers per minute, pace and the average length', () => {
    const current = [fact('a', { delivery: [voice(300, 760, 20), voice(140, 355, 10)] }), fact('b', { delivery: [voice(220, 560, 11)] })];
    expect(deliveryTrend(current, [])).toEqual({
      answers: 3, averageSeconds: 220, fillersPerMinute: 3.7, previousFillersPerMinute: null, fillersChange: null, wpm: 152, previousWpm: null, paceChange: null,
    });
  });

  it('compares with the earlier window at 0.5 fillers per minute and 10 wpm', () => {
    const current = [fact('a', { delivery: [voice(600, 1520, 41)] })];
    const earlier = [fact('e', { day: '2026-11-01', delivery: [voice(600, 1500, 68)] })];
    expect(deliveryTrend(current, earlier)).toMatchObject({ fillersPerMinute: 4.1, previousFillersPerMinute: 6.8, fillersChange: 'down', wpm: 152, previousWpm: 150, paceChange: 'steady' });
  });

  it('has no rates when the answers took no time', () => {
    expect(deliveryTrend([fact('a', { delivery: [voice(0, 0, 0)] })], [])).toMatchObject({ answers: 1, averageSeconds: 0, fillersPerMinute: null, wpm: null });
  });
});

describe('startTrend (026)', () => {
  it('is null without timed answers', () => {
    expect(startTrend([fact('a')], [fact('e', { starts: [3] })])).toBeNull();
  });

  it('averages every timed answer of the window to one decimal and compares with the earlier window', () => {
    const current = [fact('a', { starts: [2, 4.5] }), fact('b', { starts: [6] })];
    expect(startTrend(current, [fact('e', { starts: [8, 9] })])).toEqual({ answers: 3, averageSeconds: 4.2, previousAverageSeconds: 8.5, change: 'down' });
  });

  it('calls a change under one second steady, and has no change without earlier answers', () => {
    expect(startTrend([fact('a', { starts: [4] })], [fact('e', { starts: [4.5] })])).toMatchObject({ change: 'steady' });
    expect(startTrend([fact('a', { starts: [4] })], [])).toMatchObject({ previousAverageSeconds: null, change: null });
  });
});

describe('trendsOf', () => {
  it('builds the whole view for the day', () => {
    const view = trendsOf({ today: TODAY, facts: [graded('a', TODAY, 3, { dimensions: dims(['x', 'X', 3]), delivery: [voice(60, 150, 3)] })], categories: CATEGORIES, readiness: [] });
    expect(view).toMatchObject({ today: TODAY, from: '2026-11-30', types: [{ type: 'behavioral', mean: 3 }], weakest: [{ id: 'x' }], delivery: { answers: 1, fillersPerMinute: 3, wpm: 150 }, start: null });
  });
});

describe('soloTrend (036)', () => {
  const patterns: Record<string, { id: string; name: string }> = { a: { id: 'intervals', name: 'Intervals' }, b: { id: 'intervals', name: 'Intervals' }, c: { id: 'trees', name: 'Trees' } };
  const patternOf = (q: string) => patterns[q];
  const solo = (id: string, question: string, over: Partial<NonNullable<SessionFact['solo']>> = {}) =>
    fact(id, { type: 'solo-coding', solo: { question, language: 'python', solved: true, withHelp: false, solveMs: 600_000, timeMs: 700_000, hints: 1, firstSubmit: true, submitted: true, hidden: null, ...over } });

  it('is null without a solo attempt', () => expect(soloTrend([fact('x')], patternOf)).toBeNull());

  it('counts distinct solved problems by pattern, the first-Submit rate, the median and hints per solve', () => {
    const facts = [
      solo('1', 'a', { solveMs: 300_000, hints: 0 }),
      solo('2', 'a', { solveMs: 900_000, hints: 2, firstSubmit: false }),
      solo('3', 'b', { solveMs: 600_000, hints: 1 }),
      solo('4', 'c', { solved: false, solveMs: null, firstSubmit: false, hints: 3 }),
      solo('5', 'c', { solved: false, solveMs: null, firstSubmit: false, submitted: false }),
    ];
    expect(soloTrend(facts, patternOf)).toEqual({
      attempts: 5, solved: 2, byPattern: [{ id: 'intervals', name: 'Intervals', solved: 2 }], firstSubmitRate: 0.5, medianSolveMs: 600_000, hintsPerSolve: 1,
    });
  });

  it('is part of the Trends view for the window only', () => {
    const view = trendsOf({ today: TODAY, facts: [solo('old', 'a', { }), solo('new', 'c')].map((f, i) => (i === 0 ? { ...f, day: '2026-10-01' } : { ...f, day: TODAY })), categories: CATEGORIES, readiness: [], patternOf });
    expect(view.solo).toMatchObject({ attempts: 1, byPattern: [{ id: 'trees', solved: 1 }] });
    expect(view.types).toEqual([]);
  });
});

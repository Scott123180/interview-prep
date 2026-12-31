import { describe, expect, it } from 'vitest';
import { ReadinessViewSchema } from './planApi.ts';
import { TrendsViewSchema } from './trendsApi.ts';

const row = { layer: 'foundation', layerName: 'Foundation', round: null, category: 'behavioral', categoryName: 'Behavioral', target: 3.5, mean: 3.4, sessions: 3, label: 'almost' };

describe('TrendsViewSchema', () => {
  it('parses a full view', () => {
    const view = {
      library: true, today: '2026-12-30', from: '2026-11-30',
      types: [{ type: 'behavioral', name: 'Behavioral', mean: 3.4, sessions: 3, readiness: { ...row, previous: 2.9, trend: 'up' } }],
      weakest: [{ id: 'specifics', name: 'Specifics and metrics', mean: 2.4, previous: null, change: null }],
      delivery: { answers: 2, averageSeconds: 220, fillersPerMinute: 4.1, previousFillersPerMinute: null, fillersChange: null, wpm: 152, previousWpm: 150, paceChange: 'steady' },
      start: { answers: 3, averageSeconds: 4.2, previousAverageSeconds: null, change: null },
      solo: { attempts: 2, solved: 1, byPattern: [{ id: 'graphs', name: 'Graphs', solved: 1 }], firstSubmitRate: 1, medianSolveMs: 60000, hintsPerSolve: 0 },
    };
    expect(TrendsViewSchema.parse(view)).toEqual(view);
  });

  it('refuses a type row without sessions', () => {
    const view = { library: true, today: '2026-12-30', from: '2026-11-30', types: [{ type: 'x', name: 'X', mean: 3, sessions: 0, readiness: null }], weakest: [], delivery: null, start: null };
    expect(TrendsViewSchema.safeParse(view).success).toBe(false);
  });
});

describe('ReadinessViewSchema trend fields', () => {
  it('parses rows with and without previous and trend', () => {
    expect(ReadinessViewSchema.parse(row)).toEqual(row);
    expect(ReadinessViewSchema.parse({ ...row, previous: 2.9, trend: 'up' })).toMatchObject({ previous: 2.9, trend: 'up' });
    expect(ReadinessViewSchema.safeParse({ ...row, trend: 'sideways' }).success).toBe(false);
  });
});

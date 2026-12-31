import type { PlanView, ReadinessView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import type { ContentLibrary } from '../content/index.ts';
import { fact } from '../plan/testing.ts';
import { createTrendsService } from './service.ts';

const ROW: ReadinessView = { layer: 'foundation', layerName: 'Foundation', round: null, category: 'behavioral', categoryName: 'Behavioral', target: 3.5, mean: 3, sessions: 1, label: 'almost', previous: null, trend: null };
const content = { snapshot: () => ({ taxonomy: { categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [] }] }, questionsById: new Map() }), roots: () => ({ libraryDir: '/lib' }) } as unknown as ContentLibrary;
const planView = (plan: unknown) => ({ today: '2026-12-22', plan }) as unknown as PlanView;
const history = { facts: async () => [fact('a', { score: 3 })] };

describe('createTrendsService', () => {
  it('shows the plan’s foundation readiness on the type row, on the plan’s day', async () => {
    const view = await createTrendsService({ content, history, plans: { view: async () => planView({ readiness: [ROW] }) } }).view();
    expect(view).toMatchObject({ library: true, today: '2026-12-22', types: [{ type: 'behavioral', readiness: ROW }] });
  });

  it('shows no readiness without a plan', async () => {
    const view = await createTrendsService({ content, history, plans: { view: async () => planView(null) } }).view();
    expect(view.types[0]!.readiness).toBeNull();
  });
});

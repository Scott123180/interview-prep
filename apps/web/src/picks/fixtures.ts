import type { PicksView, PickView } from '@interview-prep/shared';

/** Test-only picks views. */
export function pickView(key: string, extra: Partial<PickView> = {}): PickView {
  return {
    key, source: 'plan', title: `Pick ${key}`, facts: 'Mock · 30 min', forRole: { slug: 'kestrel', name: 'Kestrel Health' }, counts: ['Foundation'], fromPlan: true,
    round: null, reasons: [`Reason for ${key}.`], practice: { role: 'kestrel', round: '', type: 'behavioral' }, score: 80, ...extra,
  };
}

export function picksView(extra: Partial<PicksView> = {}): PicksView {
  return {
    library: true, hasPlan: true, today: '2026-12-22', pick: pickView('item:i1', { title: 'Pitch run' }), alternates: [pickView('item:i2', { title: 'Story drill', forRole: null, counts: [] }), pickView('question:q1', { title: 'A question', fromPlan: false, source: 'question' })],
    wording: 'coach', failure: null, generatedAt: '2026-12-22T08:00:00.000Z', setAside: 0, coach: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' }, ...extra,
  };
}

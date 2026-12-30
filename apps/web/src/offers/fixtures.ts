import type { OfferRole, OffersView, OfferView } from '@interview-prep/shared';

/** Test-only data for the Offers screens: the wireframe's two offers. */

export const AI = { provider: 'fake' as const, model: 'fake-model', effort: 'medium' as const };

export const NORTHWIND_ROLE: OfferRole = { slug: 'northwind', company: 'Northwind', title: 'Senior EM', track: 'em', levelName: 'Senior EM', level: { id: 'senior_em', name: 'Senior EM' }, archived: false };
export const FERROUS_ROLE: OfferRole = { slug: 'ferrous', company: 'Ferrous', title: 'EM, Payments', track: 'em', levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM' }, archived: false };

const BASE = { file: '', levelName: null, level: null, currency: 'USD', base: null, bonusPercent: null, equity: null, signOn: null, team: null, teamMatch: false, work: null, decideBy: null, status: 'open', notes: null, source: 'typed', sourceRef: null, created: null, updated: null } as const;

export const NORTHWIND: OfferView = {
  offer: { ...BASE, slug: 'northwind', role: 'northwind', file: '/lib/offers/northwind.yaml', levelName: 'Senior EM', level: 'senior_em', base: 245000, bonusPercent: 15, equity: { kind: 'rsu', value: 600000, years: 4, cliffMonths: 12 }, signOn: 40000, team: { name: 'Autonomy platform', size: 14 }, teamMatch: true, decideBy: '2027-01-30' },
  role: NORTHWIND_ROLE, head: 'Northwind · Senior EM', levelName: 'Senior EM', askedFor: null, yearOne: { cash: 471750, options: false, rsu: 'counted' }, daysLeft: 12, warnings: [],
};
export const FERROUS: OfferView = {
  offer: { ...BASE, slug: 'ferrous', role: 'ferrous', file: '/lib/offers/ferrous.yaml', levelName: 'EM II', level: 'em', base: 230000, bonusPercent: 10, equity: { kind: 'options', shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 }, team: { name: 'Payments core', size: 9 }, decideBy: '2027-01-24' },
  role: FERROUS_ROLE, head: 'Ferrous · EM II', levelName: 'EM', askedFor: 'Senior EM', yearOne: { cash: 253000, options: true, rsu: 'none' }, daysLeft: 6, warnings: [],
};

export function offersView(extra: Partial<OffersView> = {}): OffersView {
  return {
    library: true, today: '2027-01-18', open: [FERROUS, NORTHWIND], decided: [], missing: [], roles: [], issues: [], priorities: ['scope', 'team', 'equity'],
    steps: [
      { role: 'ferrous', kind: 'more-time', text: 'Ferrous decides first (Jan 24): ask for more time to weigh Northwind', action: 'draft' },
      { role: 'ferrous', kind: 'counter-level', text: 'Counter Ferrous on level, not just base', action: 'roleplay' },
      { role: 'northwind', kind: 'team-match', text: 'Northwind team match: questions for each team', action: 'team' },
    ],
    mixedCurrencies: false, coach: AI, extraction: AI, ...extra,
  };
}

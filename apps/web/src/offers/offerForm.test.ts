import type { Offer, OfferRole } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { formErrors, fromOffer, serverErrors, startValues, toInput } from './offerForm.ts';

const ROLE: OfferRole = { slug: 'ferrous', company: 'Ferrous Pay', title: 'EM, Payments', track: 'em', levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM' }, archived: false };
const OFFER: Offer = {
  slug: 'ferrous', file: '/lib/offers/ferrous.yaml', role: 'ferrous', levelName: 'EM II', level: 'em', currency: 'USD', base: 230000, bonusPercent: 10,
  equity: { kind: 'options', shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 }, signOn: null, team: { name: 'Payments core', size: 9 }, teamMatch: false,
  work: 'hybrid', decideBy: '2027-01-24', status: 'open', notes: null, source: 'typed', sourceRef: null, created: null, updated: null,
};

describe('offer form', () => {
  it('starts a new offer from the role: their level name and confirmed level', () => {
    expect(startValues(ROLE)).toMatchObject({ levelName: 'EM II', level: 'senior_em', currency: 'USD', equityKind: 'none', years: '4', cliffMonths: '12', status: 'open' });
  });

  it('turns an offer into form values and back', () => {
    const values = fromOffer(OFFER);
    expect(values).toMatchObject({ base: '230000', equityKind: 'options', percent: '0.08', strike: '4.1', teamName: 'Payments core', teamSize: '9', work: 'hybrid' });
    expect(toInput(values)).toEqual({
      levelName: 'EM II', level: 'em', currency: 'USD', base: 230000, bonusPercent: 10, equity: { kind: 'options', shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 },
      signOn: null, team: { name: 'Payments core', size: 9 }, teamMatch: false, work: 'hybrid', decideBy: '2027-01-24', status: 'open', notes: null,
    });
  });

  it('sends numbers typed with commas, blanks as null, and only the chosen equity kind', () => {
    const values = { ...startValues(ROLE), base: '245,000', equityKind: 'rsu' as const, value: '600,000', percent: '1' };
    expect(toInput(values)).toMatchObject({ base: 245000, bonusPercent: null, equity: { kind: 'rsu', value: 600000, years: 4, cliffMonths: 12 }, team: null });
    expect(toInput({ ...values, equityKind: 'none' }).equity).toEqual({ kind: 'none' });
  });

  it('names bad fields with the shared rules, and maps server fields to the form', () => {
    const values = { ...startValues(ROLE), base: '-5', bonusPercent: 'ten', equityKind: 'options' as const, cliffMonths: '60', years: '4' };
    expect(formErrors(values)).toEqual({ base: 'Use 0 or more.', bonusPercent: 'Use a number.', shares: 'Give the number of shares or the percent of the company.', cliffMonths: 'The cliff cannot be longer than the vesting.' });
    expect(formErrors(fromOffer(OFFER))).toEqual({});
    expect(serverErrors([{ field: 'equity.value', message: 'x' }, { field: 'team.size', message: 'y' }, { field: 'base', message: 'z' }])).toEqual({ value: 'x', teamSize: 'y', base: 'z' });
  });
});

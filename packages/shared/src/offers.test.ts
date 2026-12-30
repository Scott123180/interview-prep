import { describe, expect, it } from 'vitest';
import {
  daysUntil,
  equityText,
  levelBelow,
  negotiationSteps,
  offerFromFile,
  OfferFileSchema,
  OfferInputSchema,
  offerSlug,
  PrioritiesFileSchema,
  type StepOffer,
  yearOne,
  OfferTermsSchema,
  withTerms,
  hasTerms,
} from './offers.ts';

const NORTHWIND = { base: 245_000, bonusPercent: 15, signOn: 40_000, equity: { kind: 'rsu' as const, value: 600_000, years: 4, cliffMonths: 12 } };
const FERROUS = { base: 230_000, bonusPercent: 10, signOn: null, equity: { kind: 'options' as const, shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 } };

describe('OfferFileSchema', () => {
  it('reads a full RSU offer and fills the defaults', () => {
    // Arrange
    const raw = { role: 'northwind', base: 245000, bonus_percent: 15, equity: { kind: 'rsu', value: 600000 }, decide_by: '2027-01-30' };
    // Act
    const parsed = OfferFileSchema.parse(raw);
    // Assert
    expect(parsed).toMatchObject({ currency: 'USD', status: 'open', source: 'typed', team_match: false, equity: { kind: 'rsu', years: 4, cliff_months: 12 } });
  });

  it('refuses a negative base, a bonus over 200% and a bad currency, naming the field', () => {
    for (const [field, value] of [['base', -1], ['bonus_percent', 201], ['currency', 'usd'], ['decide_by', '2027-13-01'], ['sign_on', 1.5]] as const) {
      const result = OfferFileSchema.safeParse({ role: 'northwind', [field]: value });
      expect(result.success, field).toBe(false);
      expect(result.error?.issues[0]?.path).toEqual([field]);
    }
  });

  it('refuses a cliff longer than the vesting', () => {
    const result = OfferFileSchema.safeParse({ role: 'n', equity: { kind: 'rsu', value: 10, years: 1, cliff_months: 13 } });
    expect(result.error?.issues[0]).toMatchObject({ path: ['equity', 'cliff_months'], message: 'The cliff cannot be longer than the vesting.' });
  });

  it('needs shares or a percent for options', () => {
    const result = OfferFileSchema.safeParse({ role: 'n', equity: { kind: 'options', strike: 2 } });
    expect(result.error?.issues[0]?.path).toEqual(['equity', 'shares']);
  });

  it('refuses a role that is not a folder name', () => {
    expect(OfferFileSchema.safeParse({ role: 'Not A Slug' }).success).toBe(false);
  });
});

describe('offerFromFile', () => {
  it('turns the file into the camelCase offer with nulls', () => {
    const file = OfferFileSchema.parse({ role: 'ferrous', base: 230000, equity: { kind: 'options', percent: 0.08, strike: 4.1 }, team: { name: 'Payments core' } });
    const offer = offerFromFile(file, 'offers/ferrous.yaml');
    expect(offer).toMatchObject({ slug: 'ferrous', file: 'offers/ferrous.yaml', base: 230000, bonusPercent: null, signOn: null, levelName: null, team: { name: 'Payments core', size: null } });
    expect(offer.equity).toEqual({ kind: 'options', shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 });
  });
});

describe('PrioritiesFileSchema', () => {
  it('keeps known priorities and refuses unknown ones', () => {
    expect(PrioritiesFileSchema.parse({ priorities: ['scope', 'team'] }).priorities).toEqual(['scope', 'team']);
    expect(PrioritiesFileSchema.safeParse({ priorities: ['money'] }).success).toBe(false);
  });

  it('reads a missing list as none', () => {
    expect(PrioritiesFileSchema.parse({}).priorities).toEqual([]);
  });
});

describe('OfferInputSchema', () => {
  it('treats blank strings as not given', () => {
    const input = OfferInputSchema.parse({ levelName: '  ', base: '', notes: '', equity: { kind: 'none' }, team: null });
    expect(input).toMatchObject({ levelName: undefined, base: undefined, notes: undefined, teamMatch: false, status: 'open' });
  });

  it('names every bad field, including equity parts', () => {
    const result = OfferInputSchema.safeParse({ base: -5, bonusPercent: 300, equity: { kind: 'rsu', value: -1, years: 4, cliffMonths: 12 } });
    const paths = result.error?.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['base', 'bonusPercent', 'equity.value']));
  });
});

describe('yearOne', () => {
  it('adds base, target bonus, sign-on and the first RSU vest (wireframe: 471,750)', () => {
    expect(yearOne(NORTHWIND)).toEqual({ cash: 471_750, options: false, rsu: 'counted' });
  });

  it('leaves options unvalued (wireframe: 253,000 + options)', () => {
    expect(yearOne(FERROUS)).toEqual({ cash: 253_000, options: true, rsu: 'none' });
  });

  it('gives no total without a base', () => {
    expect(yearOne({ ...NORTHWIND, base: null }).cash).toBeNull();
  });

  it('counts no RSUs when the cliff is longer than a year', () => {
    expect(yearOne({ ...NORTHWIND, equity: { ...NORTHWIND.equity, cliffMonths: 18 } })).toEqual({ cash: 321_750, options: false, rsu: 'cliff' });
  });

  it('rounds the bonus and the vest half up to whole units', () => {
    expect(yearOne({ base: 100_001, bonusPercent: 12.5, signOn: null, equity: { kind: 'rsu', value: 10, years: 4, cliffMonths: 0 } }).cash).toBe(100_001 + 12_500 + 3);
  });

  it('is base alone with nothing else', () => {
    expect(yearOne({ base: 200_000, bonusPercent: null, signOn: null, equity: null })).toEqual({ cash: 200_000, options: false, rsu: 'none' });
  });
});

describe('equityText', () => {
  it('describes an RSU grant and its terms', () => {
    expect(equityText(NORTHWIND.equity)).toEqual({ main: '600,000 RSU', terms: '4-yr vest · 1-yr cliff' });
  });

  it('describes options by percent with the strike', () => {
    expect(equityText(FERROUS.equity)).toEqual({ main: '0.08% options · strike 4.10', terms: '4-yr vest · 1-yr cliff' });
  });

  it('describes options by shares, with the percent when both are given, and odd cliffs in months', () => {
    expect(equityText({ kind: 'options', shares: 20000, percent: 0.1, strike: null, years: 3, cliffMonths: 6 })).toEqual({ main: '20,000 options (0.1%)', terms: '3-yr vest · 6-month cliff' });
    expect(equityText({ kind: 'rsu', value: 1, years: 4, cliffMonths: 0 }).terms).toBe('4-yr vest · no cliff');
  });

  it('says none without equity', () => {
    expect(equityText(null)).toEqual({ main: '—', terms: '' });
  });
});

describe('levelBelow', () => {
  const levels = ['em', 'senior_em', 'director'];
  it('is true when the offer is lower on the track than the role', () => {
    expect(levelBelow('em', 'senior_em', levels)).toBe(true);
  });
  it('is false at or above the role level, or when either is missing or off the track', () => {
    expect(levelBelow('senior_em', 'senior_em', levels)).toBe(false);
    expect(levelBelow('director', 'senior_em', levels)).toBe(false);
    expect(levelBelow(null, 'senior_em', levels)).toBe(false);
    expect(levelBelow('em', null, levels)).toBe(false);
    expect(levelBelow('staff', 'senior_em', levels)).toBe(false);
  });
});

describe('offerSlug', () => {
  it('is the role slug, except for the priorities file name', () => {
    expect(offerSlug('northwind')).toBe('northwind');
    expect(offerSlug('priorities')).toBe('priorities--offer');
  });
});

describe('daysUntil', () => {
  it('counts whole days, negative once passed', () => {
    expect(daysUntil('2027-01-18', '2027-01-24')).toBe(6);
    expect(daysUntil('2027-01-24', '2027-01-24')).toBe(0);
    expect(daysUntil('2027-01-25', '2027-01-24')).toBe(-1);
  });
});

describe('negotiationSteps', () => {
  const offer = (o: Partial<StepOffer> & Pick<StepOffer, 'role' | 'company'>): StepOffer => ({ decideBy: null, below: false, teamMatch: false, ...o });
  const northwind = offer({ role: 'northwind', company: 'Northwind', decideBy: '2027-01-30', teamMatch: true });
  const ferrous = offer({ role: 'ferrous', company: 'Ferrous', decideBy: '2027-01-24', below: true });

  it('orders by deadline: more time first, then the counter, then team match (wireframe)', () => {
    const steps = negotiationSteps([northwind, ferrous], '2027-01-18');
    expect(steps.map((s) => [s.role, s.kind, s.action])).toEqual([
      ['ferrous', 'more-time', 'draft'],
      ['ferrous', 'counter-level', 'roleplay'],
      ['northwind', 'counter-package', 'roleplay'],
      ['northwind', 'team-match', 'team'],
    ]);
    expect(steps.map((s) => s.text)).toEqual([
      'Ferrous decides first (Jan 24): ask for more time to weigh Northwind',
      'Counter Ferrous on level, not just base',
      'Counter Northwind on the package',
      'Northwind team match: questions for each team',
    ]);
  });

  it('asks for no time when the deadline has passed, or for the last deadline', () => {
    const steps = negotiationSteps([northwind, ferrous], '2027-01-25');
    expect(steps.filter((s) => s.kind === 'more-time')).toEqual([]);
  });

  it('counts an undated offer as later and lists undated offers last', () => {
    const later = offer({ role: 'kestrel', company: 'Kestrel' });
    const steps = negotiationSteps([later, ferrous], '2027-01-18');
    expect(steps[0]!.text).toBe('Ferrous decides first (Jan 24): ask for more time to weigh Kestrel');
    expect(steps.at(-1)!.role).toBe('kestrel');
  });

  it('names a later deadline as next and shortens long lists', () => {
    const a = offer({ role: 'a', company: 'Acme', decideBy: '2027-01-20' });
    const b = offer({ role: 'b', company: 'Bolt', decideBy: '2027-01-21' });
    const c = offer({ role: 'c', company: 'Cove', decideBy: '2027-01-22' });
    const d = offer({ role: 'd', company: 'Dune', decideBy: '2027-01-23' });
    const steps = negotiationSteps([d, c, b, a], '2027-01-18').filter((s) => s.kind === 'more-time');
    expect(steps.map((s) => s.text)).toEqual([
      'Acme decides first (Jan 20): ask for more time to weigh Bolt, Cove and others',
      'Bolt decides next (Jan 21): ask for more time to weigh Cove and Dune',
      'Cove decides next (Jan 22): ask for more time to weigh Dune',
    ]);
  });

  it('breaks deadline ties by company and gives one offer no time step', () => {
    const same = negotiationSteps([offer({ role: 'z', company: 'Zed', decideBy: '2027-01-24' }), offer({ role: 'y', company: 'Yak', decideBy: '2027-01-24' })], '2027-01-18');
    expect(same.map((s) => s.role)).toEqual(['y', 'z']);
    expect(negotiationSteps([ferrous], '2027-01-18').map((s) => s.kind)).toEqual(['counter-level']);
  });

  it('gives nothing without offers', () => {
    expect(negotiationSteps([], '2027-01-18')).toEqual([]);
  });
});

describe('OfferTermsSchema and withTerms', () => {
  const empty = OfferTermsSchema.parse({});
  const offer = OfferFileSchema.parse({ role: 'ferrous', base: 230000, equity: { kind: 'options', percent: 0.08, strike: 4.1 }, team: { name: 'Payments' }, notes: 'Keep.' });

  it('reads form text with commas as numbers and blanks as null', () => {
    const t = OfferTermsSchema.parse({ base: '245,000', bonusPercent: ' 15 ', levelName: '', decideBy: '2027-01-24' });
    expect(t).toMatchObject({ base: 245000, bonusPercent: 15, levelName: null, decideBy: '2027-01-24', signOn: null });
    expect(hasTerms(t)).toBe(true);
    expect(hasTerms(empty)).toBe(false);
  });

  it('refuses text that is not a number, naming the field', () => {
    expect(OfferTermsSchema.safeParse({ base: 'lots' }).error?.issues[0]?.path).toEqual(['base']);
  });

  it('changes only the given fields', () => {
    const next = withTerms(offer, { ...empty, base: 240000, teamSize: 9 });
    expect(next).toMatchObject({ base: 240000, notes: 'Keep.', team: { name: 'Payments', size: 9 }, equity: offer.equity });
  });

  it('updates the existing grant of the same kind, and starts a new grant with defaults otherwise', () => {
    expect(withTerms(offer, { ...empty, strike: 5 }).equity).toEqual({ kind: 'options', percent: 0.08, strike: 5, years: 4, cliff_months: 12 });
    expect(withTerms(offer, { ...empty, equityKind: 'rsu', equityValue: 400000 }).equity).toEqual({ kind: 'rsu', value: 400000, years: 4, cliff_months: 12 });
    expect(withTerms({ role: 'x', currency: 'USD', team_match: false, status: 'open', source: 'inbox' }, { ...empty, equityValue: 100000, vestingYears: 3 }).equity).toEqual({ kind: 'rsu', value: 100000, years: 3, cliff_months: 12 });
  });

  it('keeps the equity when only vesting is given and there is no grant', () => {
    expect(withTerms({ role: 'x', currency: 'USD', team_match: false, status: 'open', source: 'inbox' }, { ...empty, vestingYears: 3 }).equity).toBeUndefined();
  });
});

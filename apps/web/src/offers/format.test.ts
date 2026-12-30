import { describe, expect, it } from 'vitest';
import { decideText, money, privacyLine, teamText, yearOneText } from './format.ts';

describe('offer formatting', () => {
  it('writes money with separators, adding the code when not USD or when currencies are mixed', () => {
    expect(money(245000, 'USD', false)).toBe('245,000');
    expect(money(245000, 'USD', true)).toBe('245,000 USD');
    expect(money(90000, 'EUR', false)).toBe('90,000 EUR');
    expect(money(null, 'USD', false)).toBe('—');
  });

  it('writes the first-year estimate', () => {
    expect(yearOneText({ cash: 471750, options: false, rsu: 'counted' }, 'USD', false)).toEqual({ total: '471,750', extra: '', hint: '' });
    expect(yearOneText({ cash: 253000, options: true, rsu: 'none' }, 'USD', false)).toEqual({ total: '253,000', extra: ' + options', hint: '' });
    expect(yearOneText({ cash: 200000, options: false, rsu: 'cliff' }, 'USD', false)).toEqual({ total: '200,000', extra: '', hint: 'no RSUs vest in year 1' });
    expect(yearOneText({ cash: null, options: false, rsu: 'none' }, 'USD', false)).toEqual({ total: '—', extra: '', hint: '' });
  });

  it('writes the decide-by day with the days left', () => {
    expect(decideText('2027-01-24', 6)).toBe('Jan 24 · 6 days left');
    expect(decideText('2027-01-19', 1)).toBe('Jan 19 · 1 day left');
    expect(decideText('2027-01-18', 0)).toBe('Jan 18 · today');
    expect(decideText('2027-01-10', -8)).toBe('Jan 10 · passed');
    expect(decideText(null, null)).toBe('—');
  });

  it('writes the team and the privacy line', () => {
    expect(teamText({ team: { name: 'Payments core', size: 9 }, teamMatch: false })).toBe('Payments core, 9');
    expect(teamText({ team: null, teamMatch: true })).toBe('Team match still to come');
    expect(teamText({ team: { name: null, size: 12 }, teamMatch: true })).toBe('12 people · team match still to come');
    expect(teamText({ team: null, teamMatch: false })).toBe('—');
    expect(privacyLine({ provider: 'claude' }, { provider: 'antigravity' }))
      .toBe('Offer terms stay in your library folder. They go to Claude only when you talk to the coach with Offers turned on, and to Gemini (agy) when you press Extract on an offer letter.');
  });
});

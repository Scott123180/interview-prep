import { describe, expect, it } from 'vitest';
import { fitHeader } from './headerFit.ts';

/** A header whose content width depends on the layout it is given, like the real one. */
function header(clientWidth: number, widths: Record<string, number>) {
  const dataset: Record<string, string> = {};
  return {
    dataset,
    clientWidth,
    get scrollWidth() {
      return widths[dataset.fit ?? 'full'] ?? 0;
    },
  };
}

describe('fitHeader', () => {
  const round = ['full', 'mid', 'menu', 'tight'] as const;

  it('keeps the full header when everything fits', () => {
    const el = header(1400, { full: 1300, mid: 1100, menu: 800, tight: 700 });
    expect(fitHeader(el, round)).toBe('full');
    expect(el.dataset.fit).toBe('full');
  });

  it('steps down to the first layout that fits, so nothing is cut off', () => {
    expect(fitHeader(header(1280, { full: 1400, mid: 1200, menu: 900, tight: 800 }), round)).toBe('mid');
    expect(fitHeader(header(1000, { full: 1400, mid: 1200, menu: 900, tight: 800 }), round)).toBe('menu');
  });

  it('tries the short title before giving up the pills for the phase menu (037: seven design phases at 1280 px)', () => {
    const rounds = ['full', 'mid', 'short', 'menu', 'tight'] as const;
    expect(fitHeader(header(1280, { full: 2000, mid: 1420, short: 1240, menu: 900, tight: 800 }), rounds)).toBe('short');
    expect(fitHeader(header(1200, { full: 2000, mid: 1420, short: 1240, menu: 900, tight: 800 }), rounds)).toBe('menu');
  });

  it('ends at the last layout when even that is wider (it wraps)', () => {
    const el = header(300, { full: 1400, mid: 1200, menu: 900, tight: 400 });
    expect(fitHeader(el, round)).toBe('tight');
    expect(el.dataset.fit).toBe('tight');
  });

  it('allows a pixel of rounding', () => {
    expect(fitHeader(header(1280, { full: 1281 }), round)).toBe('full');
  });

  it('goes back up when the window grows again', () => {
    const widths = { full: 1300, mid: 1100, menu: 800, tight: 700 };
    const el = header(1000, widths);
    expect(fitHeader(el, round)).toBe('menu');
    el.clientWidth = 1400;
    expect(fitHeader(el, round)).toBe('full');
  });
});

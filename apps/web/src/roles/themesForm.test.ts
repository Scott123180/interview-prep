import { describe, expect, it } from 'vitest';
import { CONFIRMED_THEMES } from './fixtures.ts';
import { emptyRow, rowsOf, toInput } from './themesForm.ts';

describe('themes form', () => {
  it('turns themes into rows and back, keywords split on commas', () => {
    const rows = rowsOf(CONFIRMED_THEMES);
    expect(rows[0]).toEqual({ name: 'Scaling teams', keywords: 'scaling, hiring', quote: 'Experience scaling teams' });
    expect(toInput([{ ...rows[0]!, keywords: ' scaling ,, growth ' }])).toEqual({ ok: true, input: { themes: [{ name: 'Scaling teams', keywords: ['scaling', 'growth'], quote: 'Experience scaling teams' }] } });
  });

  it('drops blank rows and adds themes without a quote', () => {
    expect(toInput([emptyRow(), { name: 'Safety', keywords: 'safety', quote: null }])).toEqual({ ok: true, input: { themes: [{ name: 'Safety', keywords: ['safety'] }] } });
  });

  it('names the theme and field of a problem', () => {
    expect(toInput([{ name: 'Safety', keywords: '', quote: null }])).toEqual({ ok: false, message: 'Theme 1 keywords: Give at least one keyword.' });
    expect(toInput([{ name: 'A', keywords: 'a', quote: null }, { name: 'a', keywords: 'b', quote: null }])).toEqual({ ok: false, message: 'Theme 2 name: "a" is listed twice.' });
    expect(toInput([emptyRow()])).toEqual({ ok: false, message: 'Keep at least one theme.' });
  });
});

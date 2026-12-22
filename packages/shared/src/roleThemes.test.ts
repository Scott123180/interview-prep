import { describe, expect, it } from 'vitest';
import { THEME_LIMITS, ThemesAnswerSchema, ThemesFileSchema, ThemesInputSchema } from './roleThemes.ts';

const theme = { name: 'Scaling teams', keywords: ['scaling', 'hiring'], quote: 'Experience scaling teams', set_by: 'ai' };

describe('ThemesFileSchema', () => {
  it('reads a themes file with its extraction details', () => {
    const file = ThemesFileSchema.parse({
      status: 'suggested',
      extracted_with: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
      extracted_at: '2026-12-19T10:00:00.000Z',
      job_description_hash: '4f1c2a9be0d3c771',
      themes: [theme, { name: 'On-call health', keywords: ['on-call'], set_by: 'you' }],
    });
    expect(file.left_out).toBe(0);
    expect(file.themes[1]!.quote).toBeUndefined();
  });

  it('refuses a theme without keywords, too many keywords, or a long name', () => {
    const bad = [{ ...theme, keywords: [] }, { ...theme, keywords: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }, { ...theme, name: 'x'.repeat(THEME_LIMITS.name + 1) }];
    for (const t of bad) expect(ThemesFileSchema.safeParse({ status: 'confirmed', themes: [t] }).success).toBe(false);
  });

  it('refuses an unknown status and more than eight themes', () => {
    expect(ThemesFileSchema.safeParse({ status: 'maybe', themes: [theme] }).success).toBe(false);
    expect(ThemesFileSchema.safeParse({ status: 'confirmed', themes: Array.from({ length: 9 }, (_, i) => ({ ...theme, name: `T${i}` })) }).success).toBe(false);
  });
});

describe('ThemesAnswerSchema', () => {
  it('takes up to twelve themes, each with a quote', () => {
    expect(ThemesAnswerSchema.safeParse({ themes: [{ name: 'A', keywords: ['a'], quote: 'q' }] }).success).toBe(true);
    expect(ThemesAnswerSchema.safeParse({ themes: [{ name: 'A', keywords: ['a'] }] }).success).toBe(false);
  });
});

describe('ThemesInputSchema', () => {
  it('accepts one to eight themes with optional quotes', () => {
    expect(ThemesInputSchema.parse({ themes: [{ name: ' Scaling ', keywords: [' hiring '] }] }).themes[0]).toEqual({ name: 'Scaling', keywords: ['hiring'] });
    expect(ThemesInputSchema.safeParse({ themes: [] }).success).toBe(false);
  });

  it('refuses two themes with the same name', () => {
    const result = ThemesInputSchema.safeParse({ themes: [{ name: 'Scaling', keywords: ['a'] }, { name: 'scaling', keywords: ['b'] }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['themes', 1, 'name']);
  });
});

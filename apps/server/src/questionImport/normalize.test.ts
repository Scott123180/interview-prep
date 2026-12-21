import { describe, expect, it } from 'vitest';
import { cleanSourceLabel, normalizeText } from './normalize.ts';

describe('normalizeText', () => {
  it('ignores case, punctuation, symbols and spacing', () => {
    expect(normalizeText('  Tell me about managing an  UNDERPERFORMER!! ')).toBe('tell me about managing an underperformer');
    expect(normalizeText('Design a rate-limiter… (v2) — “fast”')).toBe('design a rate limiter v2 fast');
  });

  it('treats compatibility forms alike', () => {
    expect(normalizeText('ｆｕｌｌ width')).toBe('full width');
  });
});

describe('cleanSourceLabel', () => {
  it('removes control characters, collapses spaces and cuts at 80 characters', () => {
    expect(cleanSourceLabel(' my\u0000\nfile.csv ')).toBe('my file.csv');
    expect(cleanSourceLabel('x'.repeat(100))).toHaveLength(80);
  });

  it('falls back to "files" when nothing is left', () => {
    expect(cleanSourceLabel('\u0007 ')).toBe('files');
  });
});

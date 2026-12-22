import { describe, expect, it } from 'vitest';
import { foldText, searchTerms } from './fold.ts';

describe('foldText', () => {
  it('lowercases and strips accents without changing the length', () => {
    const text = 'Café NAÏVE Résumé';
    expect(foldText(text)).toBe('cafe naive resume');
    expect(foldText(text)).toHaveLength(text.length);
  });

  it('keeps one character for characters whose lowercase form is longer', () => {
    const text = 'İstanbul';
    expect(foldText(text)).toHaveLength(text.length);
    expect(foldText(text).slice(1)).toBe('stanbul');
  });
});

describe('searchTerms', () => {
  it('folds the query and splits it on anything but letters and digits', () => {
    expect(searchTerms('  Canary, ROLLOUT-4%  ')).toEqual(['canary', 'rollout', '4']);
  });

  it('gives no terms for spaces and punctuation only', () => {
    expect(searchTerms(' ... ?! ')).toEqual([]);
  });

  it('drops repeated terms', () => {
    expect(searchTerms('data Data')).toEqual(['data']);
  });
});

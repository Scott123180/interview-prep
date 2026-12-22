import { describe, expect, it } from 'vitest';
import { foldText } from './fold.ts';
import { findSnippet, SNIPPET_LENGTH } from './snippet.ts';

const snippet = (text: string, terms: string[]) => findSnippet(text, foldText(text), terms);
const marked = (m: { text: string; marks: { start: number; end: number }[] }) => m.marks.map((r) => m.text.slice(r.start, r.end));

describe('findSnippet', () => {
  it('returns the whole short text with the match marked', () => {
    const match = snippet('We did a canary rollout.', ['canary']);
    expect(match).toEqual({ text: 'We did a canary rollout.', marks: [{ start: 9, end: 15 }] });
  });

  it('marks every occurrence of every term, in order', () => {
    expect(marked(snippet('Canary first, then the canary rollout.', ['canary', 'rollout'])!)).toEqual(['Canary', 'canary', 'rollout']);
  });

  it('cuts a long text around the earliest match at word boundaries, with ellipses', () => {
    const words = Array.from({ length: 120 }, (_, i) => `word${i}`);
    words[80] = 'canary';
    const match = snippet(words.join(' '), ['canary'])!;
    expect(match.text.startsWith('…')).toBe(true);
    expect(match.text.endsWith('…')).toBe(true);
    expect(match.text.length).toBeLessThanOrEqual(SNIPPET_LENGTH + 2);
    expect(match.text).toMatch(/^…word\d+ /);
    expect(match.text).toMatch(/ word\d+…$/);
    expect(marked(match)).toEqual(['canary']);
  });

  it('shows line breaks as spaces', () => {
    expect(snippet('Leading an incident\nWe rolled back.', ['rolled'])!.text).toBe('Leading an incident We rolled back.');
  });

  it('matches without accents or case', () => {
    expect(marked(snippet('Le CAFÉ était fermé.', ['cafe'])!)).toEqual(['CAFÉ']);
  });

  it('returns null when no term occurs', () => {
    expect(snippet('Nothing here.', ['canary'])).toBeNull();
  });
});

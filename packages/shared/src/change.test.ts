import { describe, expect, it } from 'vitest';
import { changeOf, SCORE_STEADY } from './change.ts';

describe('changeOf', () => {
  it('has no change without both values', () => {
    expect(changeOf(3, null, SCORE_STEADY)).toBeNull();
    expect(changeOf(null, 3, SCORE_STEADY)).toBeNull();
  });

  it('is steady under the threshold, including float noise at the edge', () => {
    expect(changeOf(3.0, 3.1, SCORE_STEADY)).toBe('steady');
    expect(changeOf(2.4, 2.2, SCORE_STEADY)).toBe('up');
  });

  it('says up or down past the threshold', () => {
    expect(changeOf(2.4, 1.9, SCORE_STEADY)).toBe('up');
    expect(changeOf(4.1, 6.8, 0.5)).toBe('down');
    expect(changeOf(152, 150, 10)).toBe('steady');
  });
});

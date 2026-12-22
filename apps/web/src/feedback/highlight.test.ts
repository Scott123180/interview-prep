import { describe, expect, it } from 'vitest';
import { highlightSegments } from './highlight.ts';

describe('highlightSegments', () => {
  it('splits an answer into plain and highlighted parts in text order', () => {
    const segments = highlightSegments('One two three four five.', [
      { quote: 'four', kind: 'vague', note: 'How?' },
      { quote: 'two', kind: 'strong', note: '' },
    ]);

    expect(segments).toEqual([
      { text: 'One ' },
      { text: 'two', kind: 'strong', note: '' },
      { text: ' three ' },
      { text: 'four', kind: 'vague', note: 'How?' },
      { text: ' five.' },
    ]);
  });

  it('drops a highlight that overlaps an earlier one and ignores quotes not in this answer', () => {
    const segments = highlightSegments('abc def ghi', [
      { quote: 'abc def', kind: 'strong', note: '' },
      { quote: 'def ghi', kind: 'vague', note: '' },
      { quote: 'elsewhere', kind: 'filler', note: '' },
    ]);

    expect(segments).toEqual([{ text: 'abc def', kind: 'strong', note: '' }, { text: ' ghi' }]);
  });

  it('returns the whole text when nothing is highlighted', () => {
    expect(highlightSegments('Plain.', [])).toEqual([{ text: 'Plain.' }]);
  });
});

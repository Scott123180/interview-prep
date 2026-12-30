import { describe, expect, it } from 'vitest';
import { minutesText, rateChangeText, scoreChangeText } from './trendText.ts';

describe('scoreChangeText', () => {
  it('says up, down or flat against the earlier score, and nothing without one', () => {
    expect(scoreChangeText({ change: 'up', previous: 1.9 })).toBe('↑ from 1.9');
    expect(scoreChangeText({ change: 'down', previous: 3.1 })).toBe('↓ from 3.1');
    expect(scoreChangeText({ change: 'steady', previous: 3 })).toBe('flat');
    expect(scoreChangeText({ change: null, previous: null })).toBe('');
  });
});

describe('rateChangeText', () => {
  it('says down from, up from or steady', () => {
    expect(rateChangeText('down', 6.8)).toBe('down from 6.8');
    expect(rateChangeText('up', 3)).toBe('up from 3');
    expect(rateChangeText('steady', 150)).toBe('steady');
    expect(rateChangeText(null, null)).toBe('');
  });
});

describe('minutesText', () => {
  it('writes seconds as m:ss', () => {
    expect(minutesText(220)).toBe('3:40');
    expect(minutesText(5)).toBe('0:05');
    expect(minutesText(600)).toBe('10:00');
  });
});

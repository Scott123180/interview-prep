import { describe, expect, it } from 'vitest';
import { parseMilestone, screenshotFileName } from './screenshots-lib.ts';

describe('parseMilestone', () => {
  it('takes the milestone from the first argument', () => {
    expect(parseMilestone(['M1'], {})).toBe('M1');
  });

  it('falls back to the MILESTONE environment variable', () => {
    expect(parseMilestone([], { MILESTONE: 'M12' })).toBe('M12');
  });

  it('rejects a missing milestone with usage help', () => {
    expect(() => parseMilestone([], {})).toThrow(/npm run screenshots -- M1/);
  });

  it('rejects a name that is not M followed by digits', () => {
    expect(() => parseMilestone(['../etc'], {})).toThrow(/M<number>/);
  });
});

describe('screenshotFileName', () => {
  it('numbers files in nav order with two digits', () => {
    expect(screenshotFileName(0, 'today')).toBe('01-today.png');
    expect(screenshotFileName(9, 'settings')).toBe('10-settings.png');
  });
});

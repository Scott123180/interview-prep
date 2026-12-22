import { describe, expect, it } from 'vitest';
import { capacityText, itemFacts, layerNext, planSubtitle, sourceLabel, weekDates } from './format.ts';

describe('plan text', () => {
  it('writes a week’s dates within a month and across months', () => {
    expect(weekDates({ start: '2026-12-21', end: '2026-12-27' })).toBe('Dec 21–27');
    expect(weekDates({ start: '2026-12-28', end: '2027-01-03' })).toBe('Dec 28–Jan 3');
  });

  it('writes the subtitle with the overlay count and weekly hours', () => {
    expect(planSubtitle(1, 300)).toBe('Foundation only · 5 h a week');
    expect(planSubtitle(2, 270)).toBe('Foundation + 1 role overlay · 4.5 h a week');
    expect(planSubtitle(3, 300)).toBe('Foundation + 2 role overlays · 5 h a week');
  });

  it('writes capacity, item facts and the next date', () => {
    expect(capacityText(270, 300)).toBe('4.5 h planned / 5 h available');
    expect(itemFacts({ kind: 'mock', minutes: 45, day: 'sat' })).toBe('Mock · 45 min · Sat');
    expect(itemFacts({ kind: 'research-later', minutes: 90, day: null })).toBe('Research later · 1 h 30 min');
    expect(layerNext({ name: 'Onsite', date: '2027-01-14' }, 2027)).toBe('Onsite · Jan 14');
    expect(layerNext(null)).toBe('No date yet');
  });

  it('names each change source', () => {
    expect(['generation', 'revision', 'rules', 'auto-adjust', 'inbox'].map((s) => sourceLabel(s as never))).toEqual(['Built', 'Revised', 'Rules', 'Auto-adjust', 'Inbox']);
  });
});

import { describe, expect, it } from 'vitest';
import { aiText, countsText, forText, practicePath } from './format.ts';

describe('pick wording', () => {
  it('builds the Practice address in the pick’s order', () => {
    expect(practicePath({ practice: { role: 'kestrel', round: 'Recruiter screen', type: 'behavioral' } })).toBe('/practice?role=kestrel&round=Recruiter+screen&type=behavioral');
    expect(practicePath({ practice: { story: 'on-call' }, start: '/story-bank/on-call' })).toBe('/story-bank/on-call');
  });

  it('names the role, the other layers and the coach AI', () => {
    expect(forText({ forRole: { slug: 'k', name: 'Kestrel Health' } })).toBe('for Kestrel Health');
    expect(forText({ forRole: null })).toBe('Foundation');
    expect(countsText([])).toBeNull();
    expect(countsText(['Foundation'])).toBe('also counts toward Foundation');
    expect(countsText(['Foundation', 'Northwind', 'Kestrel'])).toBe('also counts toward Foundation, Northwind and Kestrel');
    expect(aiText({ provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' })).toBe('Claude · claude-opus-5-5 · medium');
  });
});

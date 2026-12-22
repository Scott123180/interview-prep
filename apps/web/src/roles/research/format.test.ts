import { describe, expect, it } from 'vitest';
import { brief } from './fixtures.ts';
import { ageText, aiText, runningText, sourceCount, summaryText } from './format.ts';

describe('research format', () => {
  it('says how old the brief is', () => {
    expect(ageText(0)).toBe('Researched today');
    expect(ageText(1)).toBe('Researched 1 day ago');
    expect(ageText(34)).toBe('Researched 34 days ago');
  });

  it('summarizes the brief and the model', () => {
    expect(summaryText(brief())).toBe('5 sections · 3 sources · researched Dec 22');
    expect(aiText(brief().ai)).toBe('Claude · claude-opus-5-5 · medium');
  });

  it('counts distinct sources and shows the running clock', () => {
    expect(sourceCount([{ sources: [1, 2] }, { sources: [2] }])).toBe(2);
    expect(runningText('Northwind', 65_000)).toBe('Researching Northwind… 1:05');
  });
});

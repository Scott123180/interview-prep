import { describe, expect, it } from 'vitest';
import { firstWordStart, foldText, startsWord } from './phrases.ts';

describe('foldText', () => {
  it('lowers case, turns punctuation into spaces and collapses spacing', () => {
    expect(foldText('  On-call  Health: (Values)! ')).toBe('on call health values');
  });
});

describe('startsWord', () => {
  it('matches a phrase that starts a word of the text', () => {
    expect(startsWord('Scaling the team fast', 'scal')).toBe(true);
    expect(startsWord('Onsite: behavioral (values)', 'Behavioral')).toBe(true);
  });

  it('does not match inside a word or an empty phrase', () => {
    expect(startsWord('rescaling', 'scaling')).toBe(false);
    expect(startsWord('anything', ' - ')).toBe(false);
  });
});

describe('firstWordStart', () => {
  it('gives the folded position of the earliest matching phrase, or -1', () => {
    expect(firstWordStart('Onsite: behavioral, people management', ['people management', 'behavioral'])).toBe(7);
    expect(firstWordStart('Recruiter screen', ['design'])).toBe(-1);
  });
});

import type { Suggestion } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { droppedLine, privacyLine, sourceLine, suggestionSentence } from './format.ts';

const base = { id: 's1', quote: 'q', state: 'pending', change: null, collection: null } as const;
const NO_TERMS = { levelName: null, currency: null, base: null, bonusPercent: null, equityKind: null, equityValue: null, equityShares: null, equityPercent: null, strike: null, vestingYears: null, cliffMonths: null, signOn: null, teamName: null, teamSize: null, decideBy: null };
const s = (fields: Record<string, unknown>) => ({ ...base, ...fields }) as unknown as Suggestion;

describe('suggestionSentence', () => {
  it.each<[Record<string, unknown>, string]>([
    [{ kind: 'new-role', company: 'Kestrel Health', title: 'Staff Software Engineer', track: 'ic', levelName: 'L6', jobDescription: true }, 'New role: Kestrel Health · Staff Software Engineer · L6 (IC)'],
    [{ kind: 'stage', stage: 'screening' }, 'Move to Screening'],
    [{ kind: 'round', name: 'Phone screen', date: '2027-01-06' }, 'Add round: Phone screen, Jan 6'],
    [{ kind: 'round', name: 'Onsite', date: null }, 'Add round: Onsite'],
    [{ kind: 'contact', name: 'Dana Ruiz', relation: 'Recruiter', email: 'dana@example.com' }, 'Add contact: Dana Ruiz (Recruiter) · dana@example.com'],
    [{ kind: 'level-name', levelName: 'M2' }, 'Set their level name: M2'],
    [{ kind: 'questions', questions: [{ text: 'a', quote: 'a', category: null, subcategory: null, tags: [] }] }, '1 interview question'],
    [{ kind: 'note', text: 'Cares about on-call.' }, 'Add note: Cares about on-call.'],
    [{ kind: 'story-candidate', title: 'On-call turnaround', situation: null, task: null, action: null, result: null, competencies: ['performance'] }, 'Story: On-call turnaround (performance)'],
    [{ kind: 'offer', ...NO_TERMS, base: 230000, bonusPercent: 10, equityKind: 'options', equityPercent: 0.08, decideBy: '2027-01-24' }, 'Offer terms: base 230,000 · bonus 10% · 0.08% options · decide by Jan 24'],
    [{ kind: 'offer', ...NO_TERMS, equityKind: 'rsu', equityValue: 600000, signOn: 40000 }, 'Offer terms: 600,000 RSU · sign-on 40,000'],
    [{ kind: 'offer', ...NO_TERMS, teamName: 'Payments' }, 'Offer terms'],
  ])('describes %o', (fields, sentence) => {
    expect(suggestionSentence(s(fields), 2027)).toBe(sentence);
  });
});

describe('labels', () => {
  it('names the source, the file and the day', () => {
    expect(sourceLine({ source: 'paste', fileName: null, received: '2026-12-21T10:00:00.000Z' }, 2026)).toBe('Pasted · Dec 21');
    expect(sourceLine({ source: 'watch', fileName: 'notes.txt', received: '2026-12-21T10:00:00.000Z' }, 2026)).toBe('Watch folder · notes.txt · Dec 21');
  });

  it('says where the text goes and how many suggestions were left out', () => {
    expect(privacyLine({ provider: 'claude', model: 'claude-opus-5-5', effort: 'low' })).toBe("Extract sends an item's text to Claude (claude-opus-5-5, low effort). Nothing is sent until you press Extract.");
    expect(droppedLine(0)).toBe('');
    expect(droppedLine(1)).toBe('1 suggestion was left out because its quote is not in the text.');
    expect(droppedLine(2)).toBe('2 suggestions were left out because their quotes are not in the text.');
  });
});

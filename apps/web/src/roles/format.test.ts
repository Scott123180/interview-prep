import type { TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { EM_TRACK, summary } from './fixtures.ts';
import { eventSentence, levelLine, levelNameIn, nextLine, shortDate } from './format.ts';

const AT = '2026-12-03T09:00:00.000Z';

describe('levelLine', () => {
  it('shows their level name, the mapped level and its status', () => {
    expect(levelLine(summary({ levelName: 'M2', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' } }))).toBe('M2 → Senior EM ✓');
    expect(levelLine(summary({ levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM', status: 'suggested' } }))).toBe('EM II → Senior EM · unconfirmed');
    expect(levelLine(summary({ level: { id: 'staff', name: 'Staff', status: 'confirmed' } }))).toBe('Staff ✓');
  });

  it('shows the level name alone, nothing, or an unknown level', () => {
    expect(levelLine(summary({ levelName: 'L6' }))).toBe('L6');
    expect(levelLine(summary())).toBe('');
    expect(levelLine(summary({ levelName: 'L6', level: { id: 'gone', name: null, status: 'confirmed' } }))).toBe('L6 → "gone" (not on the scale)');
  });
});

describe('dates', () => {
  it('formats a day, with the year only when it is not the current one', () => {
    expect(shortDate('2026-12-23', 2026)).toBe('Dec 23');
    expect(shortDate('2027-01-14', 2026)).toBe('Jan 14, 2027');
    expect(nextLine({ date: '2026-12-23', label: 'Recruiter screen' }, 2026)).toBe('Recruiter screen Dec 23');
  });
});

describe('eventSentence', () => {
  const name = levelNameIn(EM_TRACK);
  it.each<[TimelineEvent, string]>([
    [{ at: AT, kind: 'created', stage: 'researching' }, 'Role added in Researching'],
    [{ at: AT, kind: 'stage', from: 'applied', to: 'screening' }, 'Moved from Applied to Screening'],
    [{ at: AT, kind: 'note', text: 'HM call' }, 'HM call'],
    [{ at: AT, kind: 'level-suggested', level: 'senior_em', confidence: 'high' }, 'Level suggested: Senior EM (high confidence)'],
    [{ at: AT, kind: 'level-confirmed', level: 'senior_em', by: 'ai' }, 'Level confirmed: Senior EM'],
    [{ at: AT, kind: 'level-confirmed', level: 'director', by: 'you' }, 'Level confirmed: Director (your choice)'],
    [{ at: AT, kind: 'edited', fields: ['title', 'jobDescription'] }, 'Details edited: title, job description'],
    [{ at: AT, kind: 'archived' }, 'Archived'],
    [{ at: AT, kind: 'restored' }, 'Restored'],
    [{ at: AT, kind: 'practiced', session: 's1', mock: 'Behavioral', round: 'Onsite' }, 'Practiced Onsite (Behavioral mock)'],
    [{ at: AT, kind: 'practiced', session: 's1', mock: 'Behavioral' }, 'Practiced a Behavioral mock'],
  ])('describes %j', (event, sentence) => {
    expect(eventSentence(event, name)).toBe(sentence);
  });

  it('shows inbox changes, undos and where a change came from', () => {
    expect(eventSentence({ at: AT, kind: 'applied', text: 'Contact added: Dana Ruiz' }, name)).toBe('Contact added: Dana Ruiz');
    expect(eventSentence({ at: AT, kind: 'researched', sources: 7, file: '2026-12-22-brief.md' }, name)).toBe('Researched the company (7 sources)');
    expect(eventSentence({ at: AT, kind: 'research', action: 'accepted', finding: 'values', text: 'Safety first' }, name)).toBe('Research: added company values to grading — Safety first');
    expect(eventSentence({ at: AT, kind: 'research', action: 'removed', finding: 'values', text: 'Safety first' }, name)).toBe('Research: removed company values from grading');
    expect(eventSentence({ at: AT, kind: 'research', action: 'accepted', finding: 'persona', text: 'HM' }, name)).toBe('Research: added the persona HM');
    expect(eventSentence({ at: AT, kind: 'research', action: 'accepted', finding: 'questions', text: '2 reported questions to Reported: N' }, name)).toBe('Research: added 2 reported questions to Reported: N');
    expect(eventSentence({ at: AT, kind: 'research', action: 'dismissed', finding: 'level', text: 'Two teams' }, name)).toBe('Research: dismissed the level hint — Two teams');
    expect(eventSentence({ at: AT, kind: 'research', action: 'restored', finding: 'persona', text: 'HM' }, name)).toBe('Research: brought back the interviewer persona');
    expect(eventSentence({ at: AT, kind: 'undone', text: 'Undid: Moved to Screening' }, name)).toBe('Undid: Moved to Screening');
    expect(eventSentence({ at: AT, kind: 'stage', from: 'applied', to: 'screening', via: 'Re: Phone screen' }, name)).toBe('Moved from Applied to Screening · from the inbox: Re: Phone screen');
  });

  it('falls back to the level id when the scale lacks it', () => {
    expect(eventSentence({ at: AT, kind: 'level-confirmed', level: 'gone', by: 'ai' }, name)).toBe('Level confirmed: gone');
  });
});

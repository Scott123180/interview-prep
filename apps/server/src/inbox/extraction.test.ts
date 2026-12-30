import type { ExtractionAnswer } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { checkAnswer, extractionRequest } from './extraction.ts';
import { makeItem, makeRole } from './testing.ts';

const TEXT = 'Hi! I’m Dana Ruiz, Recruiter at Larkspur. We would like to move you to the screening stage — a phone screen on January 6.';
const ROLES = new Set(['larkspur']);
const answer = (suggestions: ExtractionAnswer['suggestions'], role: ExtractionAnswer['role'] = null): ExtractionAnswer => ({ summary: 'Recruiter email.', role, suggestions });

describe('extractionRequest', () => {
  it('renders the item, today and one line per role', async () => {
    const prompt = await extractionRequest(createPromptLoader(), makeItem({ text: TEXT }), [makeRole({ levelName: 'M2' })], '2026-12-21');
    expect(prompt).toContain('Today: 2026-12-21');
    expect(prompt).toContain('- larkspur: Larkspur Systems · Engineering Manager (stage: applied; their level: M2)');
    expect(prompt).toContain(TEXT);
  });

  it('says when there are no roles yet', async () => {
    expect(await extractionRequest(createPromptLoader(), makeItem(), [], '2026-12-21')).toContain('(no roles yet)');
  });
});

describe('checkAnswer', () => {
  it('keeps suggestions whose quote is in the text, storing the exact passage, and counts the rest', () => {
    const checked = checkAnswer(answer([
      { kind: 'stage', quote: 'move you to the screening stage - a phone screen', stage: 'screening' },
      { kind: 'contact', quote: "I'm Dana Ruiz, Recruiter", name: 'Dana Ruiz', relation: 'Recruiter', email: null },
      { kind: 'note', quote: 'They loved your design round', text: 'Loved the design round' },
    ]), TEXT, ROLES, 1);
    expect(checked.suggestions.map((s) => [s.id, s.kind, s.quote, s.state])).toEqual([
      ['s1', 'stage', 'move you to the screening stage — a phone screen', 'pending'],
      ['s2', 'contact', 'I’m Dana Ruiz, Recruiter', 'pending'],
    ]);
    expect(checked.dropped).toBe(1);
  });

  it('keeps only the questions whose quote is found, and drops an empty questions suggestion', () => {
    const q = (text: string, quote: string) => ({ text, quote, category: null, subcategory: null, tags: [] });
    const checked = checkAnswer(answer([
      { kind: 'questions', quote: 'x', questions: [q('Why Larkspur?', 'Recruiter at Larkspur'), q('Invented', 'not in the text')] },
      { kind: 'questions', quote: 'y', questions: [q('Also invented', 'nowhere')] },
    ]), TEXT, ROLES, 1);
    expect(checked.suggestions).toHaveLength(1);
    expect(checked.suggestions[0]).toMatchObject({ kind: 'questions', quote: 'Recruiter at Larkspur', questions: [{ text: 'Why Larkspur?' }] });
    expect(checked.dropped).toBe(2);
  });

  it('keeps a role match only for a library role with a real quote, and then drops a new-role proposal', () => {
    const newRole = { kind: 'new-role' as const, quote: 'Larkspur', company: 'Larkspur', title: 'EM', track: 'em' as const, levelName: null, jobDescription: false };
    expect(checkAnswer(answer([newRole], { slug: 'larkspur', quote: 'Recruiter at Larkspur' }), TEXT, ROLES, 1)).toMatchObject({ role: { slug: 'larkspur' }, suggestions: [], dropped: 0 });
    expect(checkAnswer(answer([newRole], { slug: 'unknown', quote: 'Larkspur' }), TEXT, ROLES, 1)).toMatchObject({ role: null, suggestions: [{ kind: 'new-role' }] });
  });

  it('drops a suggestion that failed validation (null) and counts it, keeping the rest', () => {
    const checked = checkAnswer(answer([null, { kind: 'stage', quote: 'screening stage', stage: 'screening' }]), TEXT, ROLES, 1);
    expect(checked.suggestions.map((s) => s.kind)).toEqual(['stage']);
    expect(checked.dropped).toBe(1);
  });

  it('drops offer terms that state nothing and counts them (024)', () => {
    const empty = { kind: 'offer', quote: 'screening stage', levelName: null, currency: null, base: null, bonusPercent: null, equityKind: null, equityValue: null, equityShares: null, equityPercent: null, strike: null, vestingYears: null, cliffMonths: null, signOn: null, teamName: null, teamSize: null, decideBy: null } as const;
    const checked = checkAnswer(answer([empty, { ...empty, base: 230000 }]), TEXT, ROLES, 1);
    expect(checked.suggestions.map((s) => s.kind)).toEqual(['offer']);
    expect(checked.dropped).toBe(1);
  });

  it('numbers ids after the ones the item already has', () => {
    const checked = checkAnswer(answer([{ kind: 'stage', quote: 'screening stage', stage: 'screening' }]), TEXT, ROLES, 4);
    expect(checked.suggestions[0]!.id).toBe('s4');
  });
});

describe('story candidates (019)', () => {
  const REVIEW = 'Sam rebuilt the on-call rotation and cut missed pages to zero in 60 days.';
  const story = { kind: 'story-candidate' as const, quote: 'cut missed pages to zero in 60 days', title: 'On-call turnaround', situation: null, task: null, action: 'Rebuilt the rotation', result: 'Zero missed pages', competencies: ['performance', 'made-up'] };

  it('lists the competencies a story can show in the request', async () => {
    const prompt = await extractionRequest(createPromptLoader(), makeItem({ text: REVIEW }), [], '2026-12-21', [{ id: 'performance', name: 'Performance' }]);
    expect(prompt).toContain('- performance: Performance');
  });

  it('keeps only known competency ids on a story candidate', () => {
    const checked = checkAnswer(answer([story]), REVIEW, ROLES, 1, new Set(['performance']));
    expect(checked.suggestions[0]).toMatchObject({ kind: 'story-candidate', competencies: ['performance'], state: 'pending' });
  });

  it('lists a repeated competency once, so the draft story file stays valid', () => {
    const checked = checkAnswer(answer([{ ...story, competencies: ['performance', 'performance'] }]), REVIEW, ROLES, 1, new Set(['performance']));
    expect(checked.suggestions[0]).toMatchObject({ competencies: ['performance'] });
  });
});

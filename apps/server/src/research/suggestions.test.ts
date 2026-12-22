import type { BriefSuggestions, FindingAction, FindingKind } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { acceptQuestions, transition } from './suggestions.ts';

const all: BriefSuggestions = {
  values: { state: 'pending', items: [{ name: 'Safety first', sources: [1] }, { name: 'Own it', sources: [1] }] },
  persona: { state: 'pending', name: 'Safety HM', pushback: 'medium', description: 'Calm.', rounds: [], sources: [1] },
  questions: { state: 'pending', items: [{ text: 'Why us?', sources: [1] }, { text: 'Why now?', sources: [1] }] },
  level: { state: 'pending', text: 'M2 is two teams.', sources: [1] },
  process: { state: 'pending', text: 'Five rounds.', sources: [1] },
};

const withState = (kind: FindingKind, state: 'pending' | 'accepted' | 'dismissed'): BriefSuggestions => ({ ...all, [kind]: { ...all[kind]!, state } });

describe('transition', () => {
  it.each<[FindingKind, FindingAction, 'pending' | 'accepted' | 'dismissed', 'pending' | 'accepted' | 'dismissed', string, string]>([
    ['values', 'accept', 'pending', 'accepted', 'accepted', 'Safety first, Own it'],
    ['values', 'remove', 'accepted', 'pending', 'removed', 'Safety first, Own it'],
    ['persona', 'accept', 'pending', 'accepted', 'accepted', 'Safety HM'],
    ['questions', 'dismiss', 'pending', 'dismissed', 'dismissed', '2 reported questions'],
    ['level', 'dismiss', 'pending', 'dismissed', 'dismissed', 'M2 is two teams.'],
    ['process', 'restore', 'dismissed', 'pending', 'restored', 'Five rounds.'],
  ])('%s %s moves %s to %s with a timeline event', (kind, action, from, to, eventAction, text) => {
    const step = transition(withState(kind, from), kind, action);
    expect(step.suggestions[kind]?.state).toBe(to);
    expect(step.event).toEqual({ action: eventAction, finding: kind, text });
  });

  it.each<[FindingKind, FindingAction, 'pending' | 'accepted' | 'dismissed']>([
    ['values', 'accept', 'accepted'],
    ['values', 'remove', 'pending'],
    ['persona', 'remove', 'accepted'],
    ['questions', 'accept', 'pending'],
    ['level', 'accept', 'pending'],
    ['process', 'restore', 'pending'],
    ['persona', 'dismiss', 'dismissed'],
  ])('refuses %s %s from %s', (kind, action, from) => {
    expect(() => transition(withState(kind, from), kind, action)).toThrow(expect.objectContaining({ code: 'not_pending', status: 409 }));
  });

  it('refuses a suggestion the brief does not have', () => {
    expect(() => transition({}, 'values', 'accept')).toThrow(expect.objectContaining({ code: 'not_pending' }));
  });

  it('points reported questions to the review instead of accepting them here', () => {
    expect(() => transition(all, 'questions', 'accept')).toThrow('Use Review questions to pick the questions to keep.');
  });
});

describe('acceptQuestions', () => {
  it('marks the questions accepted with their collection and names the count', () => {
    const step = acceptQuestions(all, 'reported-northwind', 'Reported: Northwind', 2);
    expect(step.suggestions.questions).toMatchObject({ state: 'accepted', collection: 'reported-northwind' });
    expect(step.event).toEqual({ action: 'accepted', finding: 'questions', text: '2 reported questions to Reported: Northwind' });
  });
});

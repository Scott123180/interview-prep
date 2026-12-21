import { describe, expect, it } from 'vitest';
import { nextStep, turnKind } from './steps.ts';

describe('nextStep after an answer', () => {
  it('allows a follow-up or the next question while both remain', () => {
    expect(nextStep({ asked: 1, planned: 3, followUps: 0, timeUp: false })).toBe('follow-up-or-next');
    expect(nextStep({ asked: 1, planned: 3, followUps: 1, timeUp: false })).toBe('follow-up-or-next');
  });

  it('moves on after two follow-ups', () => {
    expect(nextStep({ asked: 1, planned: 3, followUps: 2, timeUp: false })).toBe('next');
  });

  it('allows a follow-up or the closing on the last question, then only the closing', () => {
    expect(nextStep({ asked: 3, planned: 3, followUps: 1, timeUp: false })).toBe('follow-up-or-close');
    expect(nextStep({ asked: 3, planned: 3, followUps: 2, timeUp: false })).toBe('close');
  });

  it('closes when the time is up, whatever remains', () => {
    expect(nextStep({ asked: 1, planned: 4, followUps: 0, timeUp: true })).toBe('close');
  });
});

describe('turnKind', () => {
  it('takes the marker when the step allows it', () => {
    expect(turnKind('follow-up-or-next', 'FOLLOW_UP')).toBe('follow-up');
    expect(turnKind('follow-up-or-next', 'NEXT')).toBe('question');
    expect(turnKind('follow-up-or-close', 'FOLLOW_UP')).toBe('follow-up');
    expect(turnKind('follow-up-or-close', 'END')).toBe('closing');
  });

  it("falls back to the step's progress when the marker is missing or not allowed", () => {
    expect(turnKind('follow-up-or-next', undefined)).toBe('question');
    expect(turnKind('follow-up-or-next', 'END')).toBe('question');
    expect(turnKind('next', 'FOLLOW_UP')).toBe('question');
    expect(turnKind('follow-up-or-close', 'NEXT')).toBe('closing');
    expect(turnKind('close', 'FOLLOW_UP')).toBe('closing');
  });

  it('treats the opening as the first question', () => {
    expect(turnKind('open', 'END')).toBe('question');
  });
});

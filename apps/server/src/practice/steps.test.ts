import { describe, expect, it } from 'vitest';
import { codingStep, codingTurnKind, designStep, designTurnKind, nextStep, smallTalkStep, turnKind } from './steps.ts';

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

describe('system design steps (020)', () => {
  it('closes when time is up, wraps up in Wrap-up, steers on when over time, else continues', () => {
    expect(designStep({ timeUp: true, phase: 'requirements', over: false })).toBe('close');
    expect(designStep({ timeUp: false, phase: 'wrap-up', over: true })).toBe('design-wrap-up');
    expect(designStep({ timeUp: false, phase: 'api', over: true })).toBe('design-over');
    expect(designStep({ timeUp: false, phase: 'api', over: false })).toBe('design');
  });

  it('makes every reply a follow-up except the opening, the close and an end in Wrap-up', () => {
    expect(designTurnKind('open', undefined)).toBe('question');
    expect(designTurnKind('design', 'END')).toBe('follow-up');
    expect(designTurnKind('design-over', 'NEXT_PHASE')).toBe('follow-up');
    expect(designTurnKind('design-wrap-up', 'FOLLOW_UP')).toBe('follow-up');
    expect(designTurnKind('design-wrap-up', 'END')).toBe('closing');
    expect(designTurnKind('close', undefined)).toBe('closing');
  });
});

describe('coding steps (021)', () => {
  it('closes when time is up, wraps up in Wrap-up, steers on when over the timebox', () => {
    expect(codingStep({ timeUp: true, phase: 'code', over: false })).toBe('close');
    expect(codingStep({ timeUp: false, phase: 'wrap-up', over: true })).toBe('coding-wrap-up');
    expect(codingStep({ timeUp: false, phase: 'code', over: true })).toBe('coding-over');
    expect(codingStep({ timeUp: false, phase: 'clarify', over: false })).toBe('coding');
  });

  it('makes every reply after the opening a follow-up until the close or an END in Wrap-up', () => {
    expect(codingTurnKind('open', undefined)).toBe('question');
    expect(codingTurnKind('coding', 'END')).toBe('follow-up');
    expect(codingTurnKind('coding-wrap-up', 'END')).toBe('closing');
    expect(codingTurnKind('close', undefined)).toBe('closing');
  });
});

describe('small talk steps (028)', () => {
  it('lets the interviewer chat once more after the first reply, then must move on', () => {
    expect(smallTalkStep(1)).toBe('small-talk');
    expect(smallTalkStep(2)).toBe('small-talk-end');
  });

  it('makes the opening small talk, keeps chatting unless the reply moves on, and always moves on at the end', () => {
    expect(turnKind('small-talk-open', undefined)).toBe('small-talk');
    expect(turnKind('small-talk', 'SMALL_TALK')).toBe('small-talk');
    expect(turnKind('small-talk', undefined)).toBe('small-talk');
    expect(turnKind('small-talk', 'NEXT')).toBe('question');
    expect(turnKind('small-talk-end', 'SMALL_TALK')).toBe('question');
    expect(turnKind('small-talk-end', undefined)).toBe('question');
  });
});

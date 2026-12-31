import { describe, expect, it } from 'vitest';
import {
  allowsLiveFeedback,
  allowsSmallTalk,
  liveFeedbackUnavailable,
  isInterviewAnswer,
  MAX_ANSWER_LENGTH,
  PracticeSetupSchema,
  plannedQuestionCount,
  ScratchpadRequestSchema,
  SessionViewSchema,
  timeLimitMs,
  TurnEventSchema,
  TranscriptEntrySchema,
  TurnRequestSchema,
} from './practiceApi.ts';

const setup = {
  type: 'behavioral',
  level: 'senior_em',
  persona: 'hiring-manager',
  pushback: 'medium',
  source: { kind: 'category', subcategory: 'conflict' },
  length: { kind: 'minutes', minutes: 35 },
  feedback: 'end',
};

describe('PracticeSetupSchema', () => {
  it('accepts every source kind', () => {
    for (const source of [{ kind: 'category' }, { kind: 'category', subcategory: 'conflict' }, { kind: 'collection', collection: 'smart:never-practiced' }, { kind: 'question', question: 'q-1' }, { kind: 'random' }]) {
      expect(PracticeSetupSchema.safeParse({ ...setup, source }).success, JSON.stringify(source)).toBe(true);
    }
  });

  it('rejects a source without the field its kind needs, and unknown kinds', () => {
    for (const source of [{ kind: 'collection' }, { kind: 'question' }, { kind: 'ai' }]) {
      expect(PracticeSetupSchema.safeParse({ ...setup, source }).success, JSON.stringify(source)).toBe(false);
    }
  });

  it('accepts only the offered lengths', () => {
    expect(PracticeSetupSchema.safeParse({ ...setup, length: { kind: 'questions', count: 3 } }).success).toBe(true);
    expect(PracticeSetupSchema.safeParse({ ...setup, length: { kind: 'questions', count: 4 } }).success).toBe(false);
    expect(PracticeSetupSchema.safeParse({ ...setup, length: { kind: 'minutes', minutes: 20 } }).success).toBe(false);
  });

  it('rejects an unknown pushback or feedback timing and a bad level id', () => {
    expect(PracticeSetupSchema.safeParse({ ...setup, pushback: 'extreme' }).success).toBe(false);
    expect(PracticeSetupSchema.safeParse({ ...setup, feedback: 'never' }).success).toBe(false);
    expect(PracticeSetupSchema.safeParse({ ...setup, level: 'Senior EM' }).success).toBe(false);
  });
});

describe('length rules', () => {
  it('plans one question per started 10 minutes, or the chosen count', () => {
    expect(([15, 35, 45, 60] as const).map((minutes) => plannedQuestionCount({ kind: 'minutes', minutes }))).toEqual([2, 4, 5, 6]);
    expect(plannedQuestionCount({ kind: 'questions', count: 5 })).toBe(5);
  });

  it('limits time only for minute lengths', () => {
    expect(timeLimitMs({ kind: 'minutes', minutes: 15 })).toBe(900_000);
    expect(timeLimitMs({ kind: 'questions', count: 1 })).toBeNull();
  });
});

describe('requests', () => {
  it('trims an answer and bounds it to 1..20 000 characters', () => {
    expect(TurnRequestSchema.parse({ answer: '  Hi  ' })).toEqual({ answer: 'Hi' });
    expect(TurnRequestSchema.parse({})).toEqual({});
    expect(TurnRequestSchema.safeParse({ answer: '   ' }).success).toBe(false);
    expect(TurnRequestSchema.safeParse({ answer: 'x'.repeat(MAX_ANSWER_LENGTH + 1) }).success).toBe(false);
  });

  it('bounds the scratchpad to 100 000 characters', () => {
    expect(ScratchpadRequestSchema.safeParse({ text: '' }).success).toBe(true);
    expect(ScratchpadRequestSchema.safeParse({ text: 'x'.repeat(100_001) }).success).toBe(false);
  });
});

const view = {
  id: '2026-12-21-behavioral-hiring-manager',
  file: '/lib/sessions/2026-12-21-behavioral-hiring-manager/session.md',
  setup,
  labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager' },
  ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
  status: 'active',
  paused: false,
  phase: 'answer',
  busy: false,
  questionNumber: 1,
  questionCount: 4,
  followUpsAsked: 0,
  startedAt: '2026-12-21T09:30:00.000Z',
  endedAt: null,
  elapsedMs: 1000,
  remainingMs: 2_099_000,
  transcript: [{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Hi. Tell me about a time…' }],
  questions: [{ id: 'q-1', title: 'Disagreeing' }],
  scratchpad: '',
  failure: null,
};

describe('SessionView and TurnEvent', () => {
  it('parse a live session and each event', () => {
    expect(SessionViewSchema.safeParse(view).success).toBe(true);
    expect(TurnEventSchema.safeParse({ type: 'text', text: 'Hi' }).success).toBe(true);
    expect(TurnEventSchema.safeParse({ type: 'done', session: view }).success).toBe(true);
    expect(TurnEventSchema.safeParse({ type: 'failure', failure: { kind: 'timeout', message: 'Try again.' }, session: view }).success).toBe(true);
  });

  it('rejects a closing entry from the candidate', () => {
    expect(SessionViewSchema.safeParse({ ...view, transcript: [{ speaker: 'you', kind: 'closing', question: null, text: 'Bye' }] }).success).toBe(false);
  });
});

describe('practice for a role (011)', () => {
  it('accepts a role with or without a round, and no role for general practice', () => {
    expect(PracticeSetupSchema.parse({ ...setup, role: { slug: 'northwind', round: ' Onsite ' } }).role).toEqual({ slug: 'northwind', round: 'Onsite' });
    expect(PracticeSetupSchema.parse({ ...setup, role: { slug: 'northwind' } }).role).toEqual({ slug: 'northwind' });
    expect(PracticeSetupSchema.parse(setup).role).toBeUndefined();
  });

  it('refuses a malformed slug or an over-long round', () => {
    expect(PracticeSetupSchema.safeParse({ ...setup, role: { slug: 'Not a slug' } }).success).toBe(false);
    expect(PracticeSetupSchema.safeParse({ ...setup, role: { slug: 'northwind', round: 'x'.repeat(81) } }).success).toBe(false);
  });
});

describe('interviewer voice (017)', () => {
  it('accepts an interviewer voice switch, absent by default', () => {
    expect(PracticeSetupSchema.parse({ ...setup, interviewerVoice: true }).interviewerVoice).toBe(true);
    expect(PracticeSetupSchema.parse(setup).interviewerVoice).toBeUndefined();
    expect(PracticeSetupSchema.safeParse({ ...setup, interviewerVoice: 'yes' }).success).toBe(false);
  });
});

describe('voice answers (016)', () => {
  it('accepts an answer mode in the setup and refuses an unknown one', () => {
    expect(PracticeSetupSchema.parse({ ...setup, answerBy: 'push-to-talk' }).answerBy).toBe('push-to-talk');
    expect(PracticeSetupSchema.parse(setup).answerBy).toBeUndefined();
    expect(PracticeSetupSchema.safeParse({ ...setup, answerBy: 'whisper' }).success).toBe(false);
  });

  it('accepts a recording id only together with an answer', () => {
    expect(TurnRequestSchema.parse({ answer: 'Hi', recording: 'r1' })).toEqual({ answer: 'Hi', recording: 'r1' });
    expect(TurnRequestSchema.safeParse({ recording: 'r1' }).success).toBe(false);
  });
});

describe('small talk (028)', () => {
  const entry = (e: object) => TranscriptEntrySchema.safeParse(e).success;

  it('accepts a small talk switch, absent by default', () => {
    expect(PracticeSetupSchema.parse({ ...setup, smallTalk: true }).smallTalk).toBe(true);
    expect(PracticeSetupSchema.parse(setup).smallTalk).toBeUndefined();
  });

  it('allows small-talk lines only from the interviewer at question 0, and only small talk and answers at question 0', () => {
    expect(entry({ speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'How is your week?' })).toBe(true);
    expect(entry({ speaker: 'you', kind: 'answer', question: 0, text: 'Good, thanks.' })).toBe(true);
    expect(entry({ speaker: 'you', kind: 'small-talk', question: 0, text: 'Hi' })).toBe(false);
    expect(entry({ speaker: 'interviewer', kind: 'small-talk', question: 1, text: 'Hi' })).toBe(false);
    expect(entry({ speaker: 'interviewer', kind: 'question', question: 0, text: 'Tell me…' })).toBe(false);
  });

  it('counts only answers to interview questions as interview answers', () => {
    expect(isInterviewAnswer({ kind: 'answer', question: 1 })).toBe(true);
    expect(isInterviewAnswer({ kind: 'answer', question: 0 })).toBe(false);
    expect(isInterviewAnswer({ kind: 'small-talk', question: 0 })).toBe(false);
  });

  it('offers small talk before conversation interviews only', () => {
    expect(['behavioral', 'people-management', 'open-ended'].every(allowsSmallTalk)).toBe(true);
    expect(allowsSmallTalk('system-design')).toBe(false);
    expect(allowsSmallTalk('coding')).toBe(false);
  });
});

describe('live feedback timings (029)', () => {
  it('accepts the hints timing in a setup', () => {
    expect(PracticeSetupSchema.parse({ ...setup, feedback: 'hints' }).feedback).toBe('hints');
  });

  it('offers notes and hints for conversation interviews only, with a reason otherwise', () => {
    expect(['behavioral', 'people-management', 'open-ended'].every(allowsLiveFeedback)).toBe(true);
    expect(liveFeedbackUnavailable('behavioral', false)).toBeUndefined();
    expect(liveFeedbackUnavailable('coding', false)).toMatch(/hint ladder/);
    expect(liveFeedbackUnavailable('system-design', false)).toMatch(/graded at the end/);
    expect(liveFeedbackUnavailable('behavioral', true)).toMatch(/full loop/);
  });
});

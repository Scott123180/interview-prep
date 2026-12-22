import type { FeedbackReport, FeedbackView, SessionView } from '@interview-prep/shared';

/** Test-only fixtures for the feedback screen. */

export const ANSWER_1 = 'I owned the on-call rotation. So, um, basically, we agreed on a 30-day plan with three goals.';
export const ANSWER_1B = 'Things got a lot better after that.';
export const ANSWER_2 = 'I hired four engineers in a quarter.';

export function session(overrides: Partial<SessionView> = {}): SessionView {
  return {
    id: 's-1',
    file: '/lib/sessions/s-1/session.md',
    setup: { type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium', source: { kind: 'category' }, length: { kind: 'minutes', minutes: 35 }, feedback: 'end' },
    labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
    status: 'completed',
    paused: false,
    phase: 'done',
    busy: false,
    questionNumber: 2,
    questionCount: 2,
    followUpsAsked: 0,
    startedAt: '2026-12-21T12:30:00.000Z',
    endedAt: '2026-12-21T12:42:34.000Z',
    elapsedMs: 754_000,
    remainingMs: null,
    transcript: [
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about an underperformer.' },
      { speaker: 'you', kind: 'answer', question: 1, text: ANSWER_1 },
      { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What changed?' },
      { speaker: 'you', kind: 'answer', question: 1, text: ANSWER_1B },
      { speaker: 'interviewer', kind: 'question', question: 2, text: 'Tell me about hiring.' },
      { speaker: 'you', kind: 'answer', question: 2, text: ANSWER_2 },
    ],
    questions: [
      { id: 'people-underperformer', title: 'Managing an underperformer' },
      { id: 'people-hiring', title: 'Hiring fast' },
    ],
    scratchpad: '',
    failure: null,
    ...overrides,
  };
}

export function report(overrides: Partial<FeedbackReport> = {}): FeedbackReport {
  return {
    session: 's-1',
    graded: '2026-12-21T13:00:00.000Z',
    level: { id: 'senior_em', name: 'Senior EM' },
    rubric: { id: 'behavioral-em', name: 'Behavioral (engineering managers)' },
    ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
    signal: 'lean-hire',
    summary: 'Clear stories and good ownership. Answers end before the outcome.',
    dimensions: [
      { id: 'structure', name: 'Structure (STAR)', score: 4, comment: 'Clear order.', evidence: ['we agreed on a 30-day plan'] },
      { id: 'specifics', name: 'Specifics and metrics', score: 2, comment: 'No numbers.', evidence: [] },
    ],
    questions: [
      {
        number: 1,
        id: 'people-underperformer',
        title: 'Managing an underperformer',
        score: 2,
        comment: '"A lot better" hides your result.',
        strengths: ['Owned the problem'],
        gaps: ['No measurable result'],
        highlights: [
          { quote: 'we agreed on a 30-day plan with three goals', kind: 'strong', note: '' },
          { quote: 'So, um, basically,', kind: 'filler', note: 'Drop the fillers.' },
          { quote: 'Things got a lot better after that.', kind: 'vague', note: 'Say what changed.' },
        ],
        outline: [
          { label: 'Situation', text: 'On-call rotation, one engineer missing pages' },
          { label: 'Result', text: '[add: missed pages after 60 days]' },
        ],
      },
      {
        number: 2,
        id: 'people-hiring',
        title: 'Hiring fast',
        score: 4,
        comment: 'Good scale.',
        strengths: ['Concrete number'],
        gaps: [],
        highlights: [{ quote: 'I hired four engineers in a quarter', kind: 'strong', note: '' }],
        outline: [
          { label: 'Situation', text: 'Hiring plan behind' },
          { label: 'Result', text: 'Four engineers in a quarter' },
        ],
      },
    ],
    nextSteps: ['Close every story with a number.', 'Rehearse the on-call story in under two minutes.'],
    quotes: { repaired: 0, dropped: 0 },
    ...overrides,
  };
}

export function feedbackView(overrides: Partial<FeedbackView> = {}): FeedbackView {
  return {
    session: session(),
    file: '/lib/sessions/s-1/feedback.md',
    state: 'none',
    step: null,
    report: null,
    issue: null,
    failure: null,
    blocked: null,
    rubric: { id: 'behavioral-em', name: 'Behavioral (engineering managers)' },
    grader: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
    missingQuestions: [],
    ...overrides,
  };
}

export const ready = (overrides: Partial<FeedbackView> = {}) => feedbackView({ state: 'ready', report: report(), ...overrides });

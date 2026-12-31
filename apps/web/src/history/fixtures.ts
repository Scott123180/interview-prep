import type { Attempt, CoachChatEntry, FeedbackReport, FeedbackView, HistoryEntry, HistoryList, SessionView } from '@interview-prep/shared';

/** Test-only fixtures for the history screens. */

const named = (id: string, name: string) => ({ id, name });

export function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: '2026-12-09-behavioral-hiring-manager',
    startedAt: new Date(2026, 11, 9, 16, 0).toISOString(),
    endedAt: new Date(2026, 11, 9, 16, 28).toISOString(),
    status: 'completed',
    type: named('behavioral', 'Behavioral'),
    level: named('senior_em', 'Senior EM'),
    persona: named('hiring-manager', 'Hiring manager'),
    questionCount: 2,
    durationMs: 28 * 60_000,
    report: { state: 'ready', signal: 'lean-hire' },
    match: null,
    role: null,
    round: null,
    loop: null,
    planWeek: null,
    planItems: [],
    solo: null,
    ...overrides,
  };
}

/** A coach conversation row (030). */
export function chat(overrides: Partial<CoachChatEntry> = {}): CoachChatEntry {
  return {
    id: '2026-12-10-check-in-next-week',
    title: 'Next week is Christmas',
    mode: 'check-in',
    modeName: 'Weekly check-in',
    startedAt: new Date(2026, 11, 10, 9, 0).toISOString(),
    messageCount: 6,
    planChanges: [],
    planWeek: null,
    match: null,
    ...overrides,
  };
}

export function historyList(sessions: HistoryEntry[] = [entry()], overrides: Partial<HistoryList> = {}): HistoryList {
  return {
    sessions,
    total: sessions.length,
    chats: [],
    chatTotal: 0,
    plan: null,
    options: {
      types: [named('behavioral', 'Behavioral'), named('people-management', 'People management')],
      subcategories: [
        { ...named('ownership', 'Ownership'), type: 'behavioral' },
        { ...named('hiring', 'Hiring'), type: 'people-management' },
      ],
      personas: [named('bar-raiser', 'Bar raiser'), named('hiring-manager', 'Hiring manager')],
      roles: [named('northwind', 'Northwind Robotics')],
    },
    issues: [],
    library: true,
    ...overrides,
  };
}

export function sessionView(overrides: Partial<SessionView> = {}): SessionView {
  return {
    id: 's-1',
    file: '/lib/sessions/s-1/session.md',
    setup: { type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium', source: { kind: 'category' }, length: { kind: 'questions', count: 3 }, feedback: 'end' },
    labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
    status: 'completed',
    paused: false,
    phase: 'done',
    busy: false,
    questionNumber: 2,
    questionCount: 2,
    followUpsAsked: 0,
    startedAt: new Date(2026, 11, 9, 16, 0).toISOString(),
    endedAt: new Date(2026, 11, 9, 16, 28).toISOString(),
    elapsedMs: 28 * 60_000,
    remainingMs: null,
    transcript: [
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about an incident you led.' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'During a canary rollout errors jumped.' },
      { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What changed afterwards?' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'We added an automatic rollback.' },
      { speaker: 'interviewer', kind: 'question', question: 2, text: 'Tell me about unclear requirements.' },
      { speaker: 'you', kind: 'answer', question: 2, text: 'We shipped a thin first version.' },
      { speaker: 'interviewer', kind: 'closing', question: null, text: 'Thanks for your time.' },
    ],
    questions: [
      { id: 'q-incident', title: 'Leading an incident' },
      { id: 'q-gone', title: 'Unclear requirements' },
    ],
    scratchpad: 'canary: 4% errors',
    failure: null,
    ...overrides,
  };
}

export function report(overrides: Partial<FeedbackReport> = {}): FeedbackReport {
  const question = (number: number, id: string, score: number) => ({ number, id, title: `Q${number}`, score, comment: 'Fine.', strengths: [], gaps: [], highlights: [], outline: [{ label: 'S', text: 'x' }, { label: 'R', text: 'y' }] });
  return {
    session: 's-1',
    graded: '2026-12-09T16:35:00.000Z',
    level: named('senior_em', 'Senior EM'),
    rubric: named('behavioral-em', 'Behavioral'),
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' },
    signal: 'lean-hire',
    summary: 'Clear.',
    dimensions: [{ id: 'structure', name: 'Structure', score: 4, comment: '', evidence: [] }],
    questions: [question(1, 'q-incident', 4), question(2, 'q-gone', 3)],
    nextSteps: ['One.', 'Two.'],
    quotes: { repaired: 0, dropped: 0 },
    ...overrides,
  };
}

export function feedbackView(overrides: Partial<FeedbackView> = {}): FeedbackView {
  return {
    session: sessionView(),
    file: '/lib/sessions/s-1/feedback.md',
    state: 'none',
    step: null,
    report: null,
    issue: null,
    failure: null,
    blocked: null,
    rubric: named('behavioral-em', 'Behavioral'),
    grader: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' },
    missingQuestions: [],
    ...overrides,
  };
}

export const graded = () => feedbackView({ state: 'ready', report: report(), missingQuestions: ['q-gone'] });

export function attempt(overrides: Partial<Attempt> = {}): Attempt {
  return {
    sessionId: '2026-12-09-behavioral-hiring-manager',
    number: 1,
    title: 'Leading an incident',
    startedAt: new Date(2026, 11, 9, 16, 0).toISOString(),
    status: 'completed',
    type: named('behavioral', 'Behavioral'),
    level: named('senior_em', 'Senior EM'),
    persona: named('hiring-manager', 'Hiring manager'),
    report: { state: 'ready', signal: 'lean-hire' },
    entries: [
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about an incident you led.' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'We rolled back in 22 minutes.' },
    ],
    review: { score: 4, comment: 'Roles and numbers.', strengths: ['Named an incident lead'], gaps: ['Little on the team'], highlights: [{ quote: 'We rolled back in 22 minutes.', kind: 'strong', note: '' }] },
    recordings: [],
    solo: null,
    ...overrides,
  };
}

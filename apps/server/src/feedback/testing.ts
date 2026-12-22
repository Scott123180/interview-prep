import { type Grade, renderTranscript, type Rubric, type SessionView, type TranscriptEntry } from '@interview-prep/shared';
import { stringify } from 'yaml';

/** Test-only builders for the feedback module. */

export const ANSWER_1 = 'I owned the on-call rotation and one engineer was missing pages. So, um, basically, I set up weekly one-on-ones and we agreed on a 30-day plan with three goals.';
export const ANSWER_1B = 'Things got a lot better after that.';
export const ANSWER_2 = 'I hired four engineers in a quarter by rewriting the loop.';

export const transcript: TranscriptEntry[] = [
  { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about an underperformer.' },
  { speaker: 'you', kind: 'answer', question: 1, text: ANSWER_1 },
  { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What changed?' },
  { speaker: 'you', kind: 'answer', question: 1, text: ANSWER_1B },
  { speaker: 'interviewer', kind: 'question', question: 2, text: 'Tell me about hiring.' },
  { speaker: 'you', kind: 'answer', question: 2, text: ANSWER_2 },
  { speaker: 'interviewer', kind: 'question', question: 3, text: 'Tell me about a failure.' },
  { speaker: 'interviewer', kind: 'closing', question: null, text: 'Thanks.' },
];

export function sessionView(overrides: Partial<SessionView> = {}): SessionView {
  return {
    id: '2026-12-21-behavioral-hiring-manager',
    file: '/library/sessions/2026-12-21-behavioral-hiring-manager/session.md',
    setup: {
      type: 'behavioral',
      level: 'senior_em',
      persona: 'hiring-manager',
      pushback: 'medium',
      source: { kind: 'category' },
      length: { kind: 'questions', count: 3 },
      feedback: 'end',
    },
    labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
    status: 'completed',
    paused: false,
    phase: 'done',
    busy: false,
    questionNumber: 3,
    questionCount: 3,
    followUpsAsked: 0,
    startedAt: '2026-12-21T09:30:00.000Z',
    endedAt: '2026-12-21T09:52:00.000Z',
    elapsedMs: 1_320_000,
    remainingMs: null,
    transcript,
    questions: [
      { id: 'people-underperformer', title: 'Managing an underperformer' },
      { id: 'people-hiring', title: 'Hiring fast' },
      { id: 'behavioral-failure', title: 'A failure' },
    ],
    scratchpad: 'secret scratchpad notes',
    failure: null,
    ...overrides,
  };
}

export function rubric(overrides: Partial<Rubric> = {}): Rubric {
  return {
    id: 'behavioral-em',
    name: 'Behavioral (engineering managers)',
    categories: ['behavioral'],
    tracks: ['em'],
    dimensions: [
      { id: 'structure', name: 'Structure (STAR)', description: 'STAR in order.', expectations: { senior_em: 'Crisp STAR across teams.' }, signals: ['Ends with a result'] },
      { id: 'specifics', name: 'Specifics and metrics', description: 'Numbers.', expectations: { em: 'One number.' }, signals: ['Quantifies the result'] },
    ],
    origin: 'built-in',
    path: 'rubrics/behavioral-em.yaml',
    file: '/content/rubrics/behavioral-em.yaml',
    ...overrides,
  };
}

/** A valid grade of the two answered questions in `transcript` against `rubric()`. */
export function grade(overrides: Partial<Grade> = {}): Grade {
  return {
    signal: 'lean-hire',
    summary: 'Clear stories and good ownership. Answers end before the outcome.',
    dimensions: [
      { id: 'structure', score: 4, comment: 'Clear order.', evidence: ['I set up weekly one-on-ones'] },
      { id: 'specifics', score: 2, comment: 'No result numbers.', evidence: ['Things got a lot better after that.'] },
    ],
    questions: [
      {
        number: 1,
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
    ...overrides,
  };
}

/** A `session.md` for `id` holding `transcript` (two answered questions, a third asked only). */
export function sessionFileText(id: string, status: 'active' | 'completed' | 'ended-early' = 'completed', entries: TranscriptEntry[] = transcript): string {
  const front = {
    id,
    started: '2026-12-21T09:30:00.000Z',
    ...(status === 'active' ? {} : { ended: '2026-12-21T09:52:00.000Z' }),
    status,
    type: 'behavioral',
    level: 'senior_em',
    persona: 'hiring-manager',
    pushback: 'medium',
    feedback: 'end',
    length: { questions: 3 },
    source: { kind: 'random' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
    paused_ms: 0,
    questions: ['people-underperformer', 'people-hiring', 'behavioral-failure'],
  };
  return `---\n${stringify(front)}---\n${renderTranscript('Behavioral', entries, ['Managing an underperformer', 'Hiring fast', 'A failure'])}`;
}

import { renderTranscript, type TranscriptEntry } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { markdown, questionMd, writeBuiltIn, writeTree } from '../content/testing.ts';

/** Test-only builders for session folders in a temp library. */

export const ENTRIES: TranscriptEntry[] = [
  { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about an incident you led.' },
  { speaker: 'you', kind: 'answer', question: 1, text: 'During a canary rollout the error rate jumped. We rolled back in 22 minutes.' },
  { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What changed afterwards?' },
  { speaker: 'you', kind: 'answer', question: 1, text: 'We added an automatic rollback.' },
  { speaker: 'interviewer', kind: 'question', question: 2, text: 'Tell me about unclear requirements.' },
  { speaker: 'you', kind: 'answer', question: 2, text: 'We shipped a thin first version.' },
  { speaker: 'interviewer', kind: 'closing', question: null, text: 'Thanks.' },
];

export interface SessionSpec {
  id: string;
  started?: string;
  ended?: string | null;
  status?: 'active' | 'completed' | 'ended-early';
  type?: string;
  level?: string;
  persona?: string;
  paused_ms?: number;
  questions?: string[];
  titles?: string[];
  entries?: TranscriptEntry[];
  role?: string;
  round?: string;
  /** The loop link of a loop round (023). */
  loop?: { id: string; round: number; of: number };
  /** Time to start per answer (026). */
  time_to_start?: { answer: number; seconds: number }[];
  /** Delivery entries (016) with kept audio files (017). */
  delivery?: Array<{ answer: number; audio?: string }>;
}

/** A valid `session.md`; `ended: null` leaves the end out. */
export function sessionMd(spec: SessionSpec): string {
  const { titles = ['Leading an incident', 'Unclear requirements'], entries = ENTRIES, ended = '2026-12-09T16:28:00.000Z', ...rest } = spec;
  const front = {
    id: rest.id,
    started: rest.started ?? '2026-12-09T16:00:00.000Z',
    ...(ended === null ? {} : { ended }),
    status: rest.status ?? 'completed',
    type: rest.type ?? 'behavioral',
    level: rest.level ?? 'senior_em',
    persona: rest.persona ?? 'hiring-manager',
    pushback: 'medium',
    feedback: 'end',
    length: { questions: 3 },
    source: { kind: 'random' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
    paused_ms: rest.paused_ms ?? 0,
    questions: rest.questions ?? ['q-incident', 'q-unclear'],
    ...(rest.role ? { role: rest.role } : {}),
    ...(rest.round ? { round: rest.round } : {}),
    ...(rest.loop ? { loop: rest.loop } : {}),
    ...(rest.time_to_start ? { time_to_start: rest.time_to_start } : {}),
    ...(rest.delivery ? { delivery: rest.delivery.map((d) => ({ seconds: 10, words: 20, wpm: 120, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 }, ...d })) } : {}),
  };
  return `---\n${stringify(front)}---\n${renderTranscript('Behavioral', entries, titles)}`;
}

export interface SoloSpec {
  id: string;
  question?: string;
  started?: string;
  /** The `solo:` block (036 data-model.md); `language` defaults to python. */
  solo?: Record<string, unknown>;
}

/** A valid solo coding attempt (036, D-560): no interview fields. */
export function soloMd(spec: SoloSpec): string {
  const question = spec.question ?? 'q-graph';
  const solved = spec.solo?.solved !== undefined;
  const front = {
    id: spec.id, started: spec.started ?? '2026-12-20T10:00:00.000Z', status: solved ? 'completed' : 'active', type: 'solo-coding', level: 'staff',
    source: { kind: 'question', question }, questions: [question], solo: { language: 'python', ...spec.solo },
  };
  return `---\n${stringify(front)}---\n# Solo coding · ${question}\n`;
}

export const SOLVED = { at_ms: 600_000, language: 'python', first_submit: true, passed: 2, total: 2, hidden_passed: 7, hidden_total: 7 };

/** A valid `feedback.md` for `session` with the given signal and per-question scores. */
export function feedbackMd(session: string, signal = 'lean-hire', scores: number[] = [4, 3], ids = ['q-incident', 'q-unclear']): string {
  const front = {
    session,
    graded: '2026-12-09T16:35:00.000Z',
    level: { id: 'senior_em', name: 'Senior EM' },
    rubric: { id: 'behavioral-em', name: 'Behavioral' },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' },
    signal,
    summary: 'Clear.',
    dimensions: [{ id: 'structure', name: 'Structure', score: 4, comment: 'Clear.', evidence: [] }],
    questions: scores.map((score, i) => ({
      number: i + 1,
      id: ids[i],
      title: `Question ${i + 1}`,
      score,
      comment: `Comment ${i + 1}.`,
      strengths: [`Strength ${i + 1}`],
      gaps: [`Gap ${i + 1}`],
      highlights: [{ quote: 'We rolled back in 22 minutes.', kind: 'strong', note: '' }],
      outline: [
        { label: 'Situation', text: 'An incident' },
        { label: 'Result', text: '22 minutes' },
      ],
    })),
    next_steps: ['One.', 'Two.'],
  };
  return `---\n${stringify(front)}---\nbody\n`;
}

/** Write session folders under `<library>/sessions/`. */
export async function writeSessions(libraryDir: string, files: Record<string, string>): Promise<void> {
  await writeTree(libraryDir, Object.fromEntries(Object.entries(files).map(([path, text]) => [`sessions/${path}`, text])));
}

/** Built-in content for history tests: two behavioral subcategories, a coding one, two personas. */
export async function writeHistoryContent(builtInDir: string): Promise<void> {
  await writeBuiltIn(builtInDir, {
    'questions/q-incident.md': questionMd({ id: 'q-incident', title: 'Leading an incident', subcategory: 'failure' }),
    'questions/q-unclear.md': questionMd({ id: 'q-unclear', title: 'Unclear requirements', subcategory: 'conflict' }),
    'questions/q-graph.md': questionMd({ id: 'q-graph', title: 'Shortest path', category: 'coding', subcategory: 'graphs' }),
    'personas/hiring-manager.md': markdown({ name: 'Hiring manager', kind: 'interviewer', pushback: 'medium' }, 'Fair.'),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
}

export interface ChatSpec {
  mode?: string;
  title?: string;
  created?: string;
  messages?: { who: 'You' | 'Coach'; text: string }[];
  proposals?: { summary: string; state: 'pending' | 'applied' | 'dismissed' | 'invalid'; message?: number }[];
}

/** A valid `coach/<id>.md` (015 contracts/files.md). */
export function chatMd(spec: ChatSpec = {}): string {
  const created = spec.created ?? '2026-12-22T09:00:00.000Z';
  const messages = spec.messages ?? [
    { who: 'You', text: 'Next week is Christmas. I can only do three hours.' },
    { who: 'Coach', text: 'Then keep the canary drill and move the design mock.' },
  ];
  const front = {
    mode: spec.mode ?? 'check-in',
    title: spec.title ?? 'Next week is Christmas',
    created,
    updated: created,
    sources: { plan: true, roles: null, sessions: true, inbox: false },
    ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'medium' },
    proposals: (spec.proposals ?? []).map((p, i) => ({ id: `c${i + 1}`, message: p.message ?? 1, summary: p.summary, state: p.state, changes: [] })),
  };
  const body = messages.map((m) => `## ${m.who} · ${created}\n\n${m.text}\n`).join('\n');
  return `---\n${stringify(front)}---\n# ${front.title}\n\n${body}`;
}

/** Write coach conversation files under `<library>/coach/`. */
export async function writeChats(libraryDir: string, files: Record<string, string>): Promise<void> {
  await writeTree(libraryDir, Object.fromEntries(Object.entries(files).map(([name, text]) => [`coach/${name}`, text])));
}

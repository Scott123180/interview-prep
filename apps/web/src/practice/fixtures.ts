import { type CodingView, type CollectionSummary, LANGUAGES, type Persona, type Question, type RunResult, type RuntimesView, type Scale, type SessionView, type TaxonomyWithCounts } from '@interview-prep/shared';

/** Test-only fixtures for the practice screens. */

export const taxonomy: TaxonomyWithCounts = {
  total: 4,
  categories: [
    { id: 'behavioral', name: 'Behavioral', description: 'STAR stories, values, collaboration', questionCount: 2, subcategories: [{ id: 'conflict', name: 'Conflict', questionCount: 2 }, { id: 'failure', name: 'Failure', questionCount: 0 }] },
    { id: 'people-management', name: 'People management', questionCount: 1, subcategories: [{ id: 'performance', name: 'Performance', questionCount: 1 }] },
    { id: 'system-design', name: 'System design', questionCount: 0, subcategories: [] },
    { id: 'coding', name: 'Coding', questionCount: 1, subcategories: [{ id: 'graphs', name: 'Graphs', questionCount: 1 }] },
    { id: 'open-ended', name: 'Open-ended', questionCount: 0, subcategories: [] },
  ],
};

export const scale: Scale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'em', name: 'EM', summary: 'One team.' }, { id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'senior', name: 'Senior', summary: 'Features.' }] },
  },
};

const located = { origin: 'built-in' as const, path: 'personas/x.md', file: '/repo/content/personas/x.md' };
export const personas: Persona[] = [
  { id: 'bar-raiser', name: 'Bar raiser', kind: 'interviewer', pushback: 'high', description: 'Probes every claim.', ...located },
  { id: 'hiring-manager', name: 'Hiring manager', kind: 'interviewer', pushback: 'medium', description: 'Owns the hire.', ...located },
];

export const collections: CollectionSummary[] = [
  { id: 'smart:never-practiced', name: 'Never practiced', kind: 'smart', questionCount: 3, editable: false, deletable: false },
  { id: 'loop', name: 'Northwind loop', kind: 'hand', questionCount: 1, editable: true, deletable: true, origin: 'library', path: 'collections/loop.yaml' },
];

export function question(overrides: Partial<Question> = {}): Question {
  return {
    id: 'peer',
    title: 'Peer conflict',
    text: 'Tell me about a conflict with a peer.',
    category: 'behavioral',
    subcategory: 'conflict',
    tracks: ['em', 'ic'],
    levels: [],
    tags: [],
    followUps: [],
    signals: [],
    pitfalls: [],
    references: [],
    source: 'built-in',
    origin: 'built-in',
    path: 'questions/behavioral/conflict/peer.md',
    file: '/repo/content/questions/behavioral/conflict/peer.md',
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
    status: 'active',
    paused: false,
    phase: 'interviewer',
    busy: false,
    questionNumber: 0,
    questionCount: 3,
    followUpsAsked: 0,
    startedAt: '2026-12-21T09:30:00.000Z',
    endedAt: null,
    elapsedMs: 0,
    remainingMs: null,
    transcript: [],
    questions: [],
    scratchpad: '',
    failure: null,
    ...overrides,
  };
}

const MIN = 60_000;

/** A coding round's view (021): the problem, phases, no runs or hints yet. */
export const codingView: CodingView = {
  problem: {
    id: 'coding-two-payments', title: 'Find two payments that add up to a refund', difficulty: 'easy', statement: 'Return the indices of two payments that add up to the refund.', function: 'twoPayments',
    signature: 'twoPayments(payments: int[], refund: int) -> int[]',
    languages: {
      python: { signature: 'def twoPayments(payments, refund)', starter: 'def twoPayments(payments, refund):\n    return []\n' },
      typescript: { signature: 'function twoPayments(payments: number[], refund: number): number[]', starter: 'export function twoPayments(payments: number[], refund: number): number[] {\n  return [];\n}\n' },
      go: { signature: 'func twoPayments(payments []int, refund int) []int', starter: 'func twoPayments(payments []int, refund int) []int {\n\treturn []int{}\n}\n' },
    },
    examples: [{ name: 'Example 1', input: '[1250, 399, 5000, 850, 2100], 2100', expected: '[0, 3]' }], constraints: ['0 ≤ n ≤ 10⁵'], hintCount: 3,
  },
  language: 'python',
  code: {},
  phase: 'clarify',
  phases: [
    { id: 'clarify', name: 'Clarify', budgetMs: 5 * MIN, usedMs: MIN, state: 'current' },
    { id: 'approach', name: 'Approach', budgetMs: 5 * MIN, usedMs: 0, state: 'upcoming' },
    { id: 'code', name: 'Code', budgetMs: 20 * MIN, usedMs: 0, state: 'upcoming' },
  ],
  suggested: null,
  hints: [],
  nudges: [],
  lastRun: null,
  final: null,
  running: false,
  silenceMs: 60_000,
};

/** A finished run of the examples (021). */
export const passingRun: RunResult = {
  mode: 'run', language: 'python', status: 'completed', message: null, passed: 1, total: 1, hidden: null, output: '', durationMs: 40, atMs: 120_000, auto: false,
  tests: [{ name: 'Example 1', input: '[1250, 399, 5000, 850, 2100], 2100', expected: '[0, 3]', actual: '[0, 3]', passed: true, stdout: '', error: null, ms: 0.1 }],
};

const IMAGE_ROWS = [
  { id: 'python', label: 'Python', languages: ['python'], sizeMb: 48 },
  { id: 'node', label: 'TypeScript and JavaScript', languages: ['typescript', 'javascript'], sizeMb: 175 },
  { id: 'java', label: 'Java', languages: ['java'], sizeMb: 311 },
  { id: 'cpp', label: 'C++', languages: ['cpp'], sizeMb: 388 },
  { id: 'go', label: 'Go', languages: ['go'], sizeMb: 265 },
  { id: 'ruby', label: 'Ruby', languages: ['ruby'], sizeMb: 80 },
] as const;

/** The code runner (033): rootless Podman with every image set up, unless `missing` names images. */
export function runtimesView(missing: string[] = [], overrides: Partial<RuntimesView> = {}): RuntimesView {
  const images = IMAGE_ROWS.map((i) => ({ ...i, languages: [...i.languages], state: missing.includes(i.id) ? ('missing' as const) : ('ready' as const), message: null }));
  const languages = Object.fromEntries(LANGUAGES.map((l) => {
    const image = images.find((i) => i.languages.includes(l))!;
    return [l, image.state === 'ready' ? { available: true, version: image.id, message: null } : { available: false, version: null, message: `${image.label} is not set up yet. Set it up in Settings › Code runner (about ${image.sizeMb} MB).` }];
  })) as RuntimesView['languages'];
  return {
    runtime: { tool: 'podman', version: '5.7.0', rootless: true, cpuLimit: false, ready: true, message: 'Podman 5.7.0, rootless: ready.', command: null },
    languages, images, setup: { running: false, done: 0, total: 0, current: null, error: null },
    ...overrides,
  };
}

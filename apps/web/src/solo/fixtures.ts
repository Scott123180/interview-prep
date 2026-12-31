import type { SoloAttemptView, SoloProblemRow, SoloProblemsView, SoloProblemView } from '@interview-prep/shared';
import { codingView } from '../practice/fixtures.ts';

/** Test fixtures for the solo screens (contracts/api.md). */
export const problem = codingView.problem!;

export function attemptView(extra: Partial<SoloAttemptView> = {}): SoloAttemptView {
  return {
    id: '2026-12-31-solo-coding-two-payments', question: problem.id, title: problem.title, startedAt: '2026-12-31T09:00:00.000Z', status: 'active', result: 'not-solved',
    language: 'python', timer: 'off', timeMs: 60_000, code: { python: 'def twoPayments(p, r):\n    return []\n' }, runs: 0, submits: 0, lastRun: null, lastSubmit: null,
    solved: null, hints: [], hintCount: 3, approachAtMs: null, unlocked: false, allHints: [], complexity: null, referenceAtMs: null, reference: null, hasReference: true,
    review: null, reviewAi: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' }, running: false, ...extra,
  };
}

export function problemView(extra: Partial<SoloProblemView> = {}): SoloProblemView {
  return { problem, pattern: { id: 'hashing', name: 'Hashing' }, whyAsked: 'The hash map trade-off.', status: 'new', attempts: [], attempt: null, library: true, ...extra };
}

export function row(id: string, extra: Partial<SoloProblemRow> = {}): SoloProblemRow {
  return { id, title: `Problem ${id}`, pattern: { id: 'hashing', name: 'Hashing' }, difficulty: 'easy', levels: [], status: 'new', last: null, best: null, ...extra };
}

export function problemsView(extra: Partial<SoloProblemsView> = {}): SoloProblemsView {
  return {
    library: true, level: { id: 'staff', name: 'Staff' },
    patterns: [{ id: 'hashing', name: 'Hashing' }, { id: 'graphs', name: 'Graphs' }],
    problems: [
      row('a', { title: 'Two payments', status: 'solved', best: { ms: 600_000, hints: 0 }, last: { startedAt: '2026-12-22T09:00:00.000Z', language: 'python' } }),
      row('b', { title: 'Shortest route', pattern: { id: 'graphs', name: 'Graphs' }, difficulty: 'medium', levels: ['staff'] }),
      row('c', { title: 'Island count', pattern: { id: 'graphs', name: 'Graphs' }, difficulty: 'easy', status: 'attempted', levels: ['senior'] }),
    ],
    ...extra,
  };
}

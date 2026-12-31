import { describe, expect, it } from 'vitest';
import {
  type AttemptFact,
  bestSolve,
  countdownMinutes,
  DEFAULT_SOLO_FILTERS,
  filterProblems,
  lastAttempt,
  nextProblem,
  patternProgress,
  problemStatus,
  resultFacts,
  SoloFrontMatterSchema,
  type SoloProblemRow,
  soloResult,
} from './solo.ts';

const fact = (over: Partial<AttemptFact> = {}): AttemptFact => ({ id: 'a', started: '2026-12-20T10:00:00.000Z', language: 'python', solved: false, solveMs: null, hints: 0, ...over });
const row = (id: string, over: Partial<SoloProblemRow> = {}): SoloProblemRow => ({
  id, title: id, pattern: { id: 'intervals', name: 'Intervals' }, difficulty: 'medium', levels: ['staff'], status: 'new', last: null, best: null, ...over,
});

describe('solo front matter', () => {
  it('fills the defaults of a fresh attempt', () => {
    const fm = SoloFrontMatterSchema.parse({ language: 'go' });
    expect(fm).toEqual({ language: 'go', timer: 'off', time_ms: 0, runs: 0, submits: 0, hints: [] });
  });

  it('refuses an unknown timer, naming the field', () => {
    const result = SoloFrontMatterSchema.safeParse({ language: 'python', timer: 'hourglass' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['timer']);
  });
});

describe('soloResult', () => {
  const solved = { at_ms: 600_000, language: 'python' as const, first_submit: true, passed: 2, total: 2, hidden_passed: 7, hidden_total: 7 };

  it('is not solved without a passing Submit', () => expect(soloResult({})).toBe('not-solved'));
  it('is solved when the reference was never seen', () => expect(soloResult({ solved })).toBe('solved'));
  it('is solved with help when the reference was seen before the passing Submit', () => expect(soloResult({ solved, reference_at_ms: 500_000 })).toBe('solved-with-help'));
  it('stays solved when the reference was seen after the passing Submit', () => expect(soloResult({ solved, reference_at_ms: 700_000 })).toBe('solved'));
});

describe('problem status, last attempt and best', () => {
  it('is new without attempts', () => expect(problemStatus([])).toBe('new'));
  it('is attempted with an unsolved attempt', () => expect(problemStatus([fact()])).toBe('attempted'));
  it('is solved once any attempt is solved', () => expect(problemStatus([fact(), fact({ solved: true, solveMs: 1 })])).toBe('solved'));

  it('names the newest attempt and its language', () => {
    expect(lastAttempt([fact(), fact({ started: '2026-12-28T10:00:00.000Z', language: 'typescript' })])).toEqual({ startedAt: '2026-12-28T10:00:00.000Z', language: 'typescript' });
  });

  it('picks the fastest solve, fewer hints on a tie', () => {
    const best = bestSolve([fact({ solved: true, solveMs: 900, hints: 0 }), fact({ solved: true, solveMs: 600, hints: 2 }), fact({ solved: true, solveMs: 600, hints: 1 }), fact({ solveMs: 100 })]);
    expect(best).toEqual({ ms: 600, hints: 1 });
  });

  it('has no best without a solve', () => expect(bestSolve([fact()])).toBeNull());
});

describe('filterProblems', () => {
  const rows = [
    row('merge', { title: 'Merge overlapping meetings' }),
    row('rooms', { title: 'Minimum meeting rooms', status: 'solved', difficulty: 'hard' }),
    row('tree', { title: 'Lowest common manager', pattern: { id: 'trees', name: 'Trees' }, levels: ['senior'] }),
    row('any', { title: 'Any level', levels: [] }),
  ];

  it('keeps everything with the default filters and no level', () => expect(filterProblems(rows, DEFAULT_SOLO_FILTERS, null)).toHaveLength(4));
  it('keeps the level, and problems with no levels', () => expect(filterProblems(rows, DEFAULT_SOLO_FILTERS, 'staff').map((r) => r.id)).toEqual(['merge', 'rooms', 'any']));
  it('filters by several patterns', () => expect(filterProblems(rows, { ...DEFAULT_SOLO_FILTERS, patterns: ['trees'] }, null).map((r) => r.id)).toEqual(['tree']));
  it('filters by difficulty', () => expect(filterProblems(rows, { ...DEFAULT_SOLO_FILTERS, difficulties: ['hard'] }, null).map((r) => r.id)).toEqual(['rooms']));
  it('filters by status', () => expect(filterProblems(rows, { ...DEFAULT_SOLO_FILTERS, statuses: ['solved'] }, null).map((r) => r.id)).toEqual(['rooms']));
  it('searches the title, ignoring case and accents', () => expect(filterProblems(rows, { ...DEFAULT_SOLO_FILTERS, q: 'MÉETING' }, null).map((r) => r.id)).toEqual(['merge', 'rooms']));
});

describe('nextProblem', () => {
  const order = ['intervals', 'trees'];

  it('takes the weakest pattern first', () => {
    const rows = [row('i1', { status: 'solved' }), row('i2'), row('t1', { pattern: { id: 'trees', name: 'Trees' } })];
    expect(nextProblem(rows, order)?.id).toBe('t1');
  });

  it('breaks a share tie by pattern order', () => {
    const rows = [row('t1', { pattern: { id: 'trees', name: 'Trees' } }), row('i1')];
    expect(nextProblem(rows, order)?.id).toBe('i1');
  });

  it('takes easier first, then attempted before new, then by title', () => {
    const rows = [row('b-hard', { difficulty: 'hard' }), row('c-new'), row('d-attempted', { status: 'attempted' }), row('a-easy', { difficulty: 'easy' })];
    expect(nextProblem(rows, order)?.id).toBe('a-easy');
    expect(nextProblem(rows.slice(0, 3), order)?.id).toBe('d-attempted');
  });

  it('skips the current problem and answers null when all are solved', () => {
    expect(nextProblem([row('i1'), row('i2')], order, 'i1')?.id).toBe('i2');
    expect(nextProblem([row('i1', { status: 'solved' })], order)).toBeNull();
  });
});

describe('patternProgress', () => {
  it('counts solved of total per pattern with problems, in pattern order', () => {
    const rows = [row('i1', { status: 'solved' }), row('i2')];
    expect(patternProgress(rows, [{ id: 'trees', name: 'Trees' }, { id: 'intervals', name: 'Intervals' }])).toEqual([{ id: 'intervals', name: 'Intervals', total: 2, solved: 1 }]);
  });
});

describe('countdown and result facts', () => {
  it('counts down 15, 25 or 40 minutes by difficulty', () => {
    expect([countdownMinutes('easy'), countdownMinutes('medium'), countdownMinutes('hard'), countdownMinutes(undefined)]).toEqual([15, 25, 40, 25]);
  });

  it('says counts, language, time, hints and first Submit', () => {
    const lastSubmit = { mode: 'submit' as const, language: 'python' as const, status: 'completed' as const, message: null, tests: [], passed: 2, total: 2, hidden: { passed: 7, total: 7 }, output: '', durationMs: 1, atMs: 845_000, auto: false };
    const solved = { atMs: 845_000, language: 'python' as const, firstSubmit: true, passed: 2, total: 2, hiddenPassed: 7, hiddenTotal: 7 };
    const hints = [{ rung: 1, atMs: 1, text: 'Sort', source: 'prepared' as const }];
    expect(resultFacts({ lastSubmit, solved, language: 'python', timeMs: 900_000, hints })).toBe('examples 2 of 2 · hidden tests 7 of 7 · Python · 14:05 · 1 hint · first Submit');
  });
});

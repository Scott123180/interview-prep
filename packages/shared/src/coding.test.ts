import { describe, expect, it } from 'vitest';
import {
  CODING_PHASES,
  CodingConfigSchema,
  CodingFrontMatterSchema,
  CodingProblemSchema,
  codingPhases,
  displayArgs,
  displayValue,
  fromRunRecord,
  problemView,
  type RunResult,
  RunStatusSchema,
  runSummary,
  spacedJson,
  summarizeProblem,
  toRunRecord,
} from './coding.ts';

const lang = { signature: 'def f(x)', starter: 'def f(x):\n    pass\n' };
const problem = (extra: Record<string, unknown> = {}) => ({
  function: 'f',
  languages: { python: lang, typescript: { signature: 'function f(x: number): number', starter: 'export function f(x: number): number {\n  return 0;\n}\n' } },
  examples: [{ args: [1], expected: 2 }],
  hidden: [{ name: 'zero', args: [0], expected: 1 }],
  hints: ['a', 'b', 'c'],
  ...extra,
});
const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => r.error?.issues.map((i) => i.path.join('.')) ?? [];

describe('CodingProblemSchema', () => {
  it('accepts a problem and defaults compare to exact and constraints to none', () => {
    const parsed = CodingProblemSchema.parse(problem());
    expect(parsed.compare).toBe('exact');
    expect(parsed.constraints).toEqual([]);
    expect(parsed.complexity).toBeUndefined();
  });

  it('requires an identifier for the function name', () => {
    expect(paths(CodingProblemSchema.safeParse(problem({ function: 'merge meetings' })))).toEqual(['function']);
  });

  it('keeps the 021 form valid with only the languages it gives, each with a starter', () => {
    const parsed = CodingProblemSchema.parse(problem({ languages: { python: lang } }));
    expect(Object.keys(parsed.languages)).toEqual(['python']);
    expect(parsed.signature).toBeNull();
    expect(paths(CodingProblemSchema.safeParse(problem({ languages: {} })))).toEqual(['languages']);
    expect(paths(CodingProblemSchema.safeParse(problem({ languages: { python: { signature: 'x', starter: '' }, typescript: lang } })))).toEqual(['languages.python.starter']);
  });

  it('limits examples to 1-10 and hidden tests to 1-30', () => {
    expect(paths(CodingProblemSchema.safeParse(problem({ examples: [] })))).toEqual(['examples']);
    expect(paths(CodingProblemSchema.safeParse(problem({ hidden: Array.from({ length: 31 }, () => ({ args: [], expected: 0 })) })))).toEqual(['hidden']);
  });

  it('asks for 3 or 4 hints', () => {
    expect(paths(CodingProblemSchema.safeParse(problem({ hints: ['a', 'b'] })))).toEqual(['hints']);
    expect(paths(CodingProblemSchema.safeParse(problem({ hints: ['a', 'b', 'c', 'd', 'e'] })))).toEqual(['hints']);
  });

  it('requires an expected value on every test, null allowed', () => {
    expect(paths(CodingProblemSchema.safeParse(problem({ examples: [{ args: [1] }] })))).toEqual(['examples.0.expected']);
    expect(CodingProblemSchema.safeParse(problem({ examples: [{ args: [1], expected: null }] })).success).toBe(true);
  });

  it('accepts the unordered compare mode and a reference complexity', () => {
    const parsed = CodingProblemSchema.parse(problem({ compare: 'unordered', complexity: { time: 'O(n)', space: 'O(1)' } }));
    expect(parsed).toMatchObject({ compare: 'unordered', complexity: { time: 'O(n)' } });
  });
});

const neutral = (extra: Record<string, unknown> = {}) => ({
  signature: 'minRooms(meetings: int[][]) -> int',
  todo: 'Return the fewest rooms.',
  examples: [{ args: [[[0, 30], [5, 10]]], expected: 2 }],
  hidden: [{ name: 'none', args: [[]], expected: 0 }],
  hints: ['a', 'b', 'c'],
  ...extra,
});

describe('CodingProblemSchema: neutral signature (033)', () => {
  it('derives the function and every language from one signature', () => {
    const parsed = CodingProblemSchema.parse(neutral());
    expect(parsed.function).toBe('minRooms');
    expect(Object.keys(parsed.languages)).toEqual(['python', 'typescript', 'javascript', 'java', 'cpp', 'go', 'ruby']);
    expect(parsed.languages.go).toEqual({ signature: 'func minRooms(meetings [][]int) int', starter: 'func minRooms(meetings [][]int) int {\n\t// Return the fewest rooms.\n\treturn 0\n}\n' });
    expect(parsed.signature?.params[0]?.name).toBe('meetings');
  });

  it('uses a hand-written starter where one is given, and a default comment without todo', () => {
    const parsed = CodingProblemSchema.parse(neutral({ todo: undefined, starters: { python: 'def minRooms(m):\n    return len(m)\n' } }));
    expect(parsed.languages.python!.starter).toBe('def minRooms(m):\n    return len(m)\n');
    expect(parsed.languages.ruby!.starter).toContain('# Write your solution here.');
  });

  it('names the field of a bad signature, a missing form, or both forms', () => {
    expect(paths(CodingProblemSchema.safeParse(neutral({ signature: 'minRooms(meetings: matrix) -> int' })))).toEqual(['signature']);
    expect(paths(CodingProblemSchema.safeParse({ ...neutral(), signature: undefined }))).toEqual(['signature']);
    expect(paths(CodingProblemSchema.safeParse(neutral({ function: 'minRooms' })))).toEqual(['function']);
  });

  it('checks each test against the parameter and return types', () => {
    const bad = CodingProblemSchema.safeParse(neutral({ examples: [{ args: [[[0, 'x']]], expected: 2 }], hidden: [{ args: [[], 1], expected: 0 }, { args: [[]], expected: 'zero' }] }));
    expect(paths(bad)).toEqual(['examples.0.args.0', 'hidden.0.args', 'hidden.1.expected']);
    expect(bad.error!.issues[0]!.message).toBe('meetings[0][1]: expected int, got "x"');
  });
});

describe('problem views', () => {
  it('summarizes a problem for the question API without hidden tests or hints', () => {
    const summary = summarizeProblem(CodingProblemSchema.parse(problem()));
    expect(summary).toMatchObject({ hintCount: 3, hiddenCount: 1 });
    expect(JSON.stringify(summary)).not.toContain('zero');
  });

  it('shows examples as display strings in the session view', () => {
    const view = problemView({ id: 'q', title: 'Q', text: 'Do it.' }, summarizeProblem(CodingProblemSchema.parse(problem({ examples: [{ args: [[1, 2], 'x'], expected: [3] }] }))));
    expect(view.examples).toEqual([{ name: 'Example 1', input: '[1, 2], "x"', expected: '[3]' }]);
    expect(spacedJson({ a: [1, { b: null }] })).toBe('{"a": [1, {"b": null}]}');
    expect(view.hintCount).toBe(3);
  });

  it('cuts long values for display', () => {
    expect(displayValue('x'.repeat(1000), 10)).toHaveLength(10);
    expect(displayArgs([1, 'a'])).toBe('1, "a"');
  });
});

describe('coding phases', () => {
  it('lists Clarify, Approach, Code, Test, Complexity and Wrap-up for 45 minutes', () => {
    expect(CODING_PHASES.map((p) => [p.name, p.minutes])).toEqual([['Clarify', 5], ['Approach', 5], ['Code', 20], ['Test', 7], ['Complexity', 3], ['Wrap-up', 5]]);
  });

  it('scales the timeboxes to the session minutes', () => {
    const phases = codingPhases([{ phase: 'clarify', atMs: 0 }], 0, { kind: 'minutes', minutes: 60 });
    expect(phases.find((p) => p.id === 'code')!.budgetMs).toBe(Math.round((20 * 60) / 45 * 60) * 1000);
  });
});

const result: RunResult = {
  mode: 'submit',
  language: 'python',
  status: 'completed',
  message: null,
  tests: [{ name: 'Example 1', input: '1', expected: '2', actual: '2', passed: true, stdout: 'x'.repeat(3000), error: null, ms: 0.2 }],
  passed: 1,
  total: 1,
  hidden: { passed: 3, total: 4 },
  output: '',
  durationMs: 50,
  atMs: 1000,
  auto: false,
};

describe('run records', () => {
  it('knows the run statuses', () => {
    expect(RunStatusSchema.options).toEqual(['completed', 'timeout', 'output_limit', 'memory', 'load_error', 'crashed', 'runtime_missing']);
  });

  it('stores a run in snake_case with hidden counts and cut output, and reads it back', () => {
    const record = toRunRecord(result);
    expect(record).toMatchObject({ hidden_passed: 3, hidden_total: 4, duration_ms: 50, at_ms: 1000 });
    expect(record.tests[0]!.stdout.length).toBe(1000);
    const back = fromRunRecord(CodingFrontMatterSchema.parse({ language: 'python', phase: 'code', timeline: [{ phase: 'clarify', at_ms: 0 }], last_run: record }).last_run!);
    expect(back.hidden).toEqual({ passed: 3, total: 4 });
    expect(back.durationMs).toBe(50);
  });

  it('reads a run without hidden tests as hidden null', () => {
    const record = toRunRecord({ ...result, mode: 'run', hidden: null });
    expect(fromRunRecord(record).hidden).toBeNull();
  });

  it('summarizes a run in one line', () => {
    expect(runSummary(result)).toBe('1 of 1 visible tests passed · hidden tests: 3 of 4 passed');
    expect(runSummary({ ...result, mode: 'run', hidden: null, status: 'timeout', message: 'Stopped after 5 s.', passed: 0 })).toBe('Stopped after 5 s. · 0 of 1 examples passed');
  });
});

describe('CodingConfigSchema', () => {
  it('defaults the silence nudge to 60 s and the timeout to 5 s', () => {
    expect(CodingConfigSchema.parse({})).toEqual({ silence_nudge_seconds: 60, timeout_seconds: 5, compile_timeout_seconds: 20, memory_mb: 256, output_kb: 64, processes: 128, cpus: 1, scratch_mb: 128, runtime: 'auto' });
  });

  it('keeps the silence threshold between 15 and 600 seconds', () => {
    expect(CodingConfigSchema.safeParse({ silence_nudge_seconds: 5 }).success).toBe(false);
  });

  it('accepts only auto, podman or docker as the runtime', () => {
    expect(CodingConfigSchema.safeParse({ runtime: 'lxc' }).success).toBe(false);
    expect(CodingConfigSchema.parse({ runtime: 'docker' }).runtime).toBe('docker');
  });
});

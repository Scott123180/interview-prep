import { type CodingTest, LANGUAGES, parseSignature, type Signature } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { containerService } from './containerTesting.ts';
import { CYCLE, FOREST, NODE_SOLUTIONS } from './nodeSolutions.fixtures.ts';
import { readCodingProblem } from './problems.ts';

// Real containers (034, D-532): ListNode and TreeNode in all seven languages. Two list and two tree
// problems from the bank run their reference and their starter in every language; a list of trees
// and a list with a cycle prove the rest of each harness's node handling.

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const file = (id: string) => content.snapshot().questions.find((q) => q.id === id)!.file;
const service = await containerService({ timeout_seconds: 10, memory_mb: 256, output_kb: 64 });
const SLOW = { timeout: 60_000 };
const sig = (text: string) => (parseSignature(text) as { ok: true; signature: Signature }).signature;

describe.concurrent.each(Object.keys(NODE_SOLUTIONS))('%s', SLOW, (id) => {
  it.each(LANGUAGES)('the reference solution in %s passes every example and hidden test', async (language) => {
    const problem = (await readCodingProblem(file(id)))!;
    const result = await service.runner.run({ language, code: NODE_SOLUTIONS[id]![language], fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden: problem.hidden });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests.filter((t) => !t.passed)).toEqual([]);
    expect(result.hidden).toEqual({ passed: problem.hidden.length, total: problem.hidden.length });
  });

  it.each(LANGUAGES)('the %s starter runs every example to a result', async (language) => {
    const problem = (await readCodingProblem(file(id)))!;
    const result = await service.runner.run({ language, code: problem.languages[language]!.starter, fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden: [] });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests.every((t) => t.error === null && t.actual !== null)).toBe(true);
  });
});

const FOREST_TESTS: CodingTest[] = [
  { args: [[[1, 2, 3], [], [5, null, 6]]], expected: [[3, 1, null, 2, 3], [], [2, 5, null, null, 6]] },
  { args: [[]], expected: [] },
];

describe.concurrent('node lists and node limits', SLOW, () => {
  it.each(LANGUAGES)('%s builds a list of trees, with an empty tree as no node, and returns one', async (language) => {
    const result = await service.runner.run({ language, code: FOREST[language], fn: 'growForest', signature: sig('growForest(trees: TreeNode[]) -> TreeNode[]'), compare: 'exact', examples: FOREST_TESTS, hidden: [] });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests.map((t) => [t.passed, t.actual])).toEqual([
      [true, '[[3, 1, null, 2, 3], [], [2, 5, null, null, 6]]'],
      [true, '[]'],
    ]);
  });

  it.each(LANGUAGES)('%s fails a test whose returned list loops back, and keeps running', async (language) => {
    const tests: CodingTest[] = [{ args: [[1, 2, 3]], expected: [1, 2, 3] }];
    const result = await service.runner.run({ language, code: CYCLE[language], fn: 'loopBack', signature: sig('loopBack(values: int[]) -> ListNode'), compare: 'exact', examples: [...tests, ...tests], hidden: [] });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests).toHaveLength(2);
    for (const t of result.tests) expect(t).toMatchObject({ passed: false, actual: null, error: expect.stringMatching(/The returned list has a cycle or more than 100000 nodes/) });
  });

  const PLAIN: Record<'python' | 'typescript' | 'javascript' | 'ruby', string> = {
    python: 'def asArray(values):\n    return values\n',
    typescript: 'export function asArray(values: number[]): any {\n  return values;\n}\n',
    javascript: 'export function asArray(values) {\n  return values;\n}\n',
    ruby: 'def asArray(values)\n  values\nend\n',
  };
  it.each(Object.keys(PLAIN) as (keyof typeof PLAIN)[])('%s fails a test that returns a plain array where the signature returns a node', async (language) => {
    const tests: CodingTest[] = [{ args: [[1, 2, 3]], expected: [1, 2, 3] }];
    const result = await service.runner.run({ language, code: PLAIN[language], fn: 'asArray', signature: sig('asArray(values: int[]) -> ListNode'), compare: 'exact', examples: tests, hidden: [] });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests[0]).toMatchObject({ passed: false, actual: null, error: expect.stringMatching(/^Return a ListNode/) });
  });
});

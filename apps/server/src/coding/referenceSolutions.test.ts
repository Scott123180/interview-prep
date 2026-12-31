import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { containerService } from './containerTesting.ts';
import { readCodingProblem } from './problems.ts';
import { referenceFile } from './referenceFiles.ts';

// Real containers (034, D-534): every built-in problem's Python reference solution passes every
// example and hidden test, so no expected value in the bank is wrong. One Python run per problem,
// concurrently; the other six languages are checked by `npm run coding:verify`.

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const coding = content.snapshot().questions.filter((q) => q.coding !== undefined);
const service = await containerService({ timeout_seconds: 10, memory_mb: 256, output_kb: 256 });

describe.concurrent('built-in reference solutions', { timeout: 60_000 }, () => {
  it.each(coding.map((q) => [q.id, q.file] as const))('%s: the Python reference passes every test', async (id, file) => {
    const problem = (await readCodingProblem(file))!;
    const code = await readFile(referenceFile(id), 'utf8');
    const result = await service.runner.run({ language: 'python', code, fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden: problem.hidden });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests.filter((t) => !t.passed)).toEqual([]);
    expect(result.hidden).toEqual({ passed: problem.hidden.length, total: problem.hidden.length });
  });
});

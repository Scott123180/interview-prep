import { LANGUAGES } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { containerService } from './containerTesting.ts';
import { readCodingProblem } from './problems.ts';
import { SEED_SOLUTIONS } from './seedSolutions.fixtures.ts';

// Real containers (033, FR-018): the starter code generated from each seed problem's signature
// compiles or loads and runs in every language. A separate file so it runs beside the solutions.
// Only the seven 033 problems here; `npm run coding:verify` runs every problem's starters (D-534).

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const coding = content.snapshot().questions.filter((q) => q.coding !== undefined && SEED_SOLUTIONS[q.id] !== undefined);
const service = await containerService({ timeout_seconds: 10, memory_mb: 128, output_kb: 16 });

describe.concurrent.each(coding.map((q) => [q.id, q.file] as const))('%s starters', { timeout: 60_000 }, (_id, file) => {
  it.each(LANGUAGES)('the %s starter runs every example to a result', async (language) => {
    const problem = (await readCodingProblem(file))!;
    const result = await service.runner.run({ language, code: problem.languages[language]!.starter, fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden: [] });
    expect(result.status, result.message ?? '').toBe('completed');
    expect(result.tests.every((t) => t.error === null && t.actual !== null)).toBe(true);
  });
});

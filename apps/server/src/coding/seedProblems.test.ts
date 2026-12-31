import { LANGUAGES } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { containerService } from './containerTesting.ts';
import { readCodingProblem } from './problems.ts';
import { SEED_SOLUTIONS } from './seedSolutions.fixtures.ts';

// Real containers (033): every seed problem's reference solution passes in every language. Fails
// with the setup command when Podman/Docker or an image is missing (containerTesting.ts). The
// seven 033 problems keep the full matrix; 034's bank runs Python references in
// referenceSolutions.test.ts and every language in `npm run coding:verify` (D-534).

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const coding = content.snapshot().questions.filter((q) => q.coding !== undefined && SEED_SOLUTIONS[q.id] !== undefined);
const service = await containerService({ timeout_seconds: 10, memory_mb: 128, output_kb: 16 });

describe('seed coding problems', () => {
  it('has the seven 033 problems with tests across easy, medium and hard, each in all seven languages (FR-005, FR-004)', () => {
    expect(coding.map((q) => q.id).sort()).toEqual(Object.keys(SEED_SOLUTIONS).sort());
    expect(coding).toHaveLength(7);
    expect(new Set(coding.map((q) => q.difficulty))).toEqual(new Set(['easy', 'medium', 'hard']));
    for (const q of coding) expect(Object.keys(q.coding!.languages)).toEqual([...LANGUAGES]);
  });

  describe.concurrent.each(coding.map((q) => [q.id, q.file] as const))('%s', { timeout: 60_000 }, (id, file) => {
    it.each(LANGUAGES)('the reference solution in %s passes every example and hidden test', async (language) => {
      const problem = (await readCodingProblem(file))!;
      const code = SEED_SOLUTIONS[id]![language];
      const result = await service.runner.run({ language, code, fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples, hidden: problem.hidden });
      expect(result.status, result.message ?? '').toBe('completed');
      expect(result.tests.filter((t) => !t.passed)).toEqual([]);
      expect(result.hidden).toEqual({ passed: problem.hidden.length, total: problem.hidden.length });
    });
  });
});

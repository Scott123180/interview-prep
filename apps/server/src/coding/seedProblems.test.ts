import { LANGUAGES } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { readCodingProblem } from './problems.ts';
import { findPython } from './python.ts';
import { createRunner } from './runner.ts';
import { SEED_SOLUTIONS } from './seedSolutions.fixtures.ts';

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const coding = content.snapshot().questions.filter((q) => q.coding !== undefined);
const runner = createRunner({ python: () => findPython({}), limits: { timeoutMs: 4000, memoryMb: 128, outputBytes: 16 * 1024 } });

describe('seed coding problems', () => {
  it('has 6-8 problems with tests across easy, medium and hard (FR-005)', () => {
    expect(coding.length).toBeGreaterThanOrEqual(6);
    expect(coding.length).toBeLessThanOrEqual(8);
    expect(new Set(coding.map((q) => q.difficulty))).toEqual(new Set(['easy', 'medium', 'hard']));
  });

  describe.concurrent.each(coding.map((q) => [q.id, q.file] as const))('%s', (id, file) => {
    it.each(LANGUAGES)('the reference solution in %s passes every example and hidden test', async (language) => {
      const problem = (await readCodingProblem(file))!;
      const code = SEED_SOLUTIONS[id]![language];
      const result = await runner.run({ language, code, fn: problem.function, compare: problem.compare, examples: problem.examples, hidden: problem.hidden });
      expect(result.status, result.message ?? '').toBe('completed');
      expect(result.tests.filter((t) => !t.passed)).toEqual([]);
      expect(result.hidden).toEqual({ passed: problem.hidden.length, total: problem.hidden.length });
    });

    it.each(LANGUAGES)('the %s starter code loads', async (language) => {
      const problem = (await readCodingProblem(file))!;
      const result = await runner.run({ language, code: problem.languages[language].starter, fn: problem.function, compare: problem.compare, examples: problem.examples, hidden: [] });
      expect(result.status).toBe('completed');
    });
  });
});

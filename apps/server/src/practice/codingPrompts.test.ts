import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { createCodingPrompts, numberedCode, resultsText } from './codingPrompts.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';

const loader = createPromptLoader();
const prompts = createCodingPrompts(loader, createInterviewerPrompts(loader));
const problem = {
  id: 'p', title: 'Two payments', difficulty: 'easy', statement: 'Return the two indices.', function: 'twoPayments', signature: null,
  languages: { python: { signature: 'def twoPayments(payments, refund)', starter: 'x' }, typescript: { signature: 'function twoPayments(payments: number[], refund: number): number[]', starter: 'y' } },
  examples: [{ name: 'Example 1', input: '[1, 2], 3', expected: '[0, 1]' }], constraints: ['n ≤ 10⁵'], hintCount: 3,
};

describe('coding interviewer prompts (021)', () => {
  it('opens with the statement, both signatures, examples, constraints and the first phase, never hidden tests or hints', async () => {
    const text = await prompts.open(problem, { kind: 'minutes', minutes: 45 });
    for (const part of ['Return the two indices.', 'def twoPayments(payments, refund)', 'function twoPayments(', 'twoPayments([1, 2], 3) → [0, 1]', 'n ≤ 10⁵', 'Clarify\n(about 5:00)']) expect(text).toContain(part);
    expect(text).not.toMatch(/hidden|hint/i);
  });

  it('lists the six phases with their timeboxes in the system prompt', async () => {
    const system = await prompts.system({ personaName: 'Ana', personaDescription: 'Kind.', pushback: 'low', levelName: 'Senior', levelSummary: 'Features.', length: { kind: 'minutes', minutes: 45 } });
    expect(system).toContain('1. Clarify 5:00\n2. Approach 5:00\n3. Code 20:00\n4. Test 7:00\n5. Complexity 3:00\n6. Wrap-up 5:00');
  });

  it('numbers code lines, cuts long code, and summarises a run with its failures', () => {
    expect(numberedCode('a\nb\n')).toBe('1 | a\n2 | b');
    expect(numberedCode('x'.repeat(30), 10)).toContain('(… 20 more characters not shown)');
    const run = { mode: 'run' as const, language: 'typescript' as const, status: 'completed' as const, message: null, passed: 0, total: 1, hidden: null, output: 'hi', durationMs: 5, atMs: 0, auto: false, tests: [{ name: 'Example 1', input: '[1, 2], 3', expected: '[0, 1]', actual: '[]', passed: false, stdout: '', error: null, ms: 1 }] };
    expect(resultsText(run)).toBe('Run in TypeScript: 0 of 1 examples passed\n- Example 1: input [1, 2], 3; expected [0, 1]; got []\nPrinted output (start): hi');
  });

  it('reads the silence nudge lines from their prompt file', async () => {
    expect(await prompts.nudges()).toContain('What are you thinking right now?');
  });
});

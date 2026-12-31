import { type CodingProblem, CodingProblemSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader } from '../ai/index.ts';
import type { CodeRunner, RunInput, RunOutcome } from '../coding/index.ts';
import { createCodingPrompts } from './codingPrompts.ts';
import { createCodingRound, HINT_FALLBACK_NOTE } from './codingRound.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';

const loader = createPromptLoader();
const prompts = createCodingPrompts(loader, createInterviewerPrompts(loader));
const problem: CodingProblem = CodingProblemSchema.parse({
  function: 'add',
  languages: { python: { signature: 'def add(a, b)', starter: 'def add(a, b):\n    pass\n' }, typescript: { signature: 'function add(a, b)', starter: 'export function add(a: number, b: number) { return 0; }\n' } },
  examples: [{ args: [1, 2], expected: 3 }],
  hidden: [{ args: [0, 0], expected: 0 }],
  hints: ['One.', 'Two.', 'Three.'],
});
const clock = { elapsedMs: 1000, timeLeftMs: 60_000, timeUp: false };

function outcome(passed: number): RunOutcome {
  return { language: 'python', status: 'completed', message: null, tests: [{ name: 'Example 1', input: '1, 2', expected: '3', actual: passed ? '3' : '0', passed: passed === 1, stdout: '', error: null, ms: 1 }], passed, total: 1, hidden: null, output: '', durationMs: 5 };
}

function round(options: { coach?: () => Promise<unknown>; run?: () => Promise<RunOutcome>; problem?: CodingProblem; inputs?: RunInput[] } = {}) {
  const saved: string[] = [];
  const runs: string[] = [];
  const runner: CodeRunner = {
    run: async (input) => {
      options.inputs?.push(input);
      runs.push(`${input.language}:${input.hidden.length}`);
      return options.run ? options.run() : outcome(1);
    },
  };
  const coach = { complete: (async () => (options.coach ? options.coach() : { hint: 'Tailored.' })) as never };
  const r = createCodingRound({ id: 's', length: { kind: 'minutes', minutes: 45 }, question: { id: 'q', title: 'Add', text: 'Add them.', followUps: [] }, problem: options.problem ?? problem, prompts, store: { writeSolution: async (_id, lang, code) => void saved.push(`${lang}:${code}`) }, runner, coach, silenceMs: 60_000, now: () => 0 });
  return { r, saved, runs };
}

const neutral = CodingProblemSchema.parse({ signature: 'add(a: int, b: int) -> int', examples: [{ args: [1, 2], expected: 3 }], hidden: [{ args: [0, 0], expected: 0 }], hints: ['One.', 'Two.', 'Three.'] });

describe('a coding round in every language (033)', () => {
  it('runs a typed language with the neutral signature', async () => {
    const inputs: RunInput[] = [];
    const { r, saved } = round({ problem: neutral, inputs });
    await r.run({ mode: 'run', language: 'go', code: 'func add(a int, b int) int { return a + b }' }, 0);
    expect(saved).toEqual(['go:func add(a int, b int) int { return a + b }']);
    expect(inputs[0]).toMatchObject({ language: 'go', fn: 'add', signature: { name: 'add', params: [{ name: 'a' }, { name: 'b' }] } });
  });

  it('refuses a language the problem does not offer (021 form: Python and TypeScript only)', async () => {
    const { r, saved } = round();
    await expect(r.run({ mode: 'run', language: 'java', code: 'class Solution {}' }, 0)).rejects.toMatchObject({ code: 'language_unavailable', status: 400 });
    expect(saved).toEqual([]);
  });

  it('starts in the first language the problem offers', () => {
    const tsOnly = CodingProblemSchema.parse({ function: 'add', languages: { typescript: { signature: 'function add()', starter: 'export function add() {}\n' } }, examples: [{ args: [], expected: 0 }], hidden: [{ args: [], expected: 0 }], hints: ['a', 'b', 'c'] });
    expect(round({ problem: tsOnly }).r.round.view!(0).coding?.language).toBe('typescript');
  });
});

describe('a coding round', () => {
  it('sends the code with an answer only when it changed, and the results only when new (D-343)', async () => {
    const { r } = round();
    const first = await r.round.afterAnswer('I would loop.', clock);
    expect(first.message).toContain("The candidate's code (Python) now reads");
    expect(first.message).toContain('1 | def add(a, b):');
    first.commit(1);
    const second = await r.round.afterAnswer('Still thinking.', clock);
    expect(second.message).not.toContain('now reads');
    second.commit(2);
    await r.run({ mode: 'run', language: 'python', code: 'def add(a, b):\n    return a + b\n' }, 2000);
    const third = await r.round.afterAnswer('Ran it.', clock);
    expect(third.message).toContain('2 |     return a + b');
    expect(third.message).toContain('Run in Python: 1 of 1 examples passed');
    third.commit(3);
    expect((await r.round.afterAnswer('Ok.', clock)).message).not.toContain('latest test run');
  });

  it('gives a restarted conversation the full code and results again', async () => {
    const { r } = round();
    await r.run({ mode: 'run', language: 'typescript', code: 'export function add(a: number, b: number) { return a + b; }' }, 0);
    const context = await r.round.resumeContext();
    expect(context).toContain('(TypeScript)');
    expect(context).toContain('latest test run');
  });

  it('runs the examples on Run and the hidden tests too on Submit, one run at a time', async () => {
    let release!: () => void;
    const { r, runs, saved } = round({ run: () => new Promise((resolve) => (release = () => resolve(outcome(0)))) });
    const pending = r.run({ mode: 'submit', language: 'python', code: 'x' }, 0);
    await expect(r.run({ mode: 'run', language: 'python', code: 'y' }, 0)).rejects.toMatchObject({ code: 'run_busy' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    expect(await pending).toMatchObject({ mode: 'submit', auto: false });
    expect(runs).toEqual(['python:1']);
    expect(saved).toEqual(['python:x']);
    expect(r.round.view(0).coding).toMatchObject({ final: { mode: 'submit' }, lastRun: { mode: 'submit' }, running: false });
  });

  it('evaluates the final code at the end unless that exact code was submitted (D-354)', async () => {
    const a = round();
    await a.r.saveCode({ language: 'python', code: 'def add(a, b):\n    return a + b\n' });
    await a.r.round.finish(5000);
    expect(a.runs).toEqual(['python:1']);
    expect(a.r.round.view(5000).coding?.final).toMatchObject({ auto: true, atMs: 5000 });
    const b = round();
    await b.r.run({ mode: 'submit', language: 'python', code: 'z' }, 0);
    await b.r.round.finish(5000);
    expect(b.runs).toEqual(['python:1']);
  });

  it('shows prepared hints for rungs 1-2 and a tailored one after, with the prepared hint and a note when the coach fails', async () => {
    const ok = round();
    expect((await ok.r.hint(10)).hint).toMatchObject({ rung: 1, text: 'One.', source: 'prepared', atMs: 10 });
    await ok.r.hint(20);
    expect(await ok.r.hint(30)).toMatchObject({ hint: { rung: 3, text: 'Tailored.', source: 'tailored' }, note: null });
    await expect(ok.r.hint(40)).rejects.toMatchObject({ code: 'no_more_hints' });
    expect(ok.r.round.frontMatter().coding?.hints.map((h) => h.at_ms)).toEqual([10, 20, 30]);
    const failing = round({ coach: async () => Promise.reject(new AiFailure('timeout', 'fake', 'slow')) });
    await failing.r.hint(1);
    await failing.r.hint(2);
    expect(await failing.r.hint(3)).toMatchObject({ hint: { text: 'Three.', source: 'prepared' }, note: HINT_FALLBACK_NOTE });
  });

  it('rotates the nudge lines, one per silence, and tells the interviewer next turn (D-345)', async () => {
    const { r } = round();
    const line = await r.nextNudge(61_000);
    expect(line).toBe('What are you thinking right now?');
    r.recordNudge(61_000, line);
    await expect(r.nextNudge(70_000)).rejects.toMatchObject({ code: 'nudge_refused' });
    expect(await r.nextNudge(130_000)).toBe("Talk me through what you're considering.");
    expect((await r.round.afterAnswer('Hmm.', clock)).message).toContain('"What are you thinking right now?"');
  });

  it('moves between phases and refuses phases of other rounds', () => {
    const { r } = round();
    expect(r.round.setPhase('code', 5000)).toBe(true);
    expect(r.round.setPhase('code', 6000)).toBe(false);
    expect(() => r.round.setPhase('deep-dive', 7000)).toThrow(/no phase "deep-dive"/);
    expect(r.round.frontMatter().coding).toMatchObject({ phase: 'code', timeline: [{ phase: 'clarify', at_ms: 0 }, { phase: 'code', at_ms: 5000 }] });
  });
});

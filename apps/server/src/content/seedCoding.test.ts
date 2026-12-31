import { type CodingProblem, LANGUAGES, type Question } from '@interview-prep/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { readCodingProblem } from '../coding/problems.ts';
import { referenceIds } from '../coding/referenceFiles.ts';
import { BUILT_IN_CONTENT_DIR } from './index.ts';
import { buildSnapshot, type ContentSnapshot } from './snapshot.ts';

// The built-in coding bank (034): counts, levels, file quality and sources, checked without
// containers. The reference solutions themselves run in coding/referenceSolutions.test.ts.

let seed: ContentSnapshot;
let coding: Question[];
let runnable: { question: Question; problem: CodingProblem }[];
let references: string[];

beforeAll(async () => {
  seed = await buildSnapshot({ builtInDir: BUILT_IN_CONTENT_DIR });
  coding = seed.questions.filter((q) => q.category === 'coding');
  const withTests = coding.filter((q) => q.coding !== undefined);
  runnable = await Promise.all(withTests.map(async (question) => ({ question, problem: (await readCodingProblem(question.file))! })));
  references = await referenceIds();
});

const IC_LEVELS = ['senior', 'staff', 'senior_staff', 'principal'];
const EM_LEVELS = ['em', 'senior_em'];
const at = (q: Question, track: 'em' | 'ic', level: string) => q.tracks.includes(track) && q.levels.includes(level);
const normalized = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

describe('built-in coding bank: size and spread (034 FR-001 to FR-004)', () => {
  it('has at least 127 problems with tests (the 7 from 033 and at least 120 new)', () => {
    expect(runnable.length).toBeGreaterThanOrEqual(127);
  });

  it('puts at least 4 problems with tests in every coding subcategory but concurrency (D-531, D-538)', () => {
    const subcategories = seed.taxonomy.categories.find((c) => c.id === 'coding')!.subcategories.map((s) => s.id);
    expect(subcategories).toHaveLength(15);
    for (const sub of subcategories.filter((s) => s !== 'concurrency')) {
      expect(runnable.filter((r) => r.question.subcategory === sub).length, sub).toBeGreaterThanOrEqual(4);
    }
  });

  it('has at least 25 problems with tests per difficulty and 40 per IC level', () => {
    for (const difficulty of ['easy', 'medium', 'hard']) expect(runnable.filter((r) => r.question.difficulty === difficulty).length, difficulty).toBeGreaterThanOrEqual(25);
    for (const level of IC_LEVELS) expect(runnable.filter((r) => at(r.question, 'ic', level)).length, level).toBeGreaterThanOrEqual(40);
  });

  it('offers easy problems at Senior and Staff and medium and hard ones at every IC level (D-535)', () => {
    for (const { question: q } of runnable) {
      const ic = q.levels.filter((l) => IC_LEVELS.includes(l));
      expect(ic, q.id).toEqual(q.difficulty === 'easy' ? ['senior', 'staff'] : IC_LEVELS);
      expect(q.tracks, q.id).toContain('ic');
    }
  });

  it('offers at least 20 easy or medium problems to engineering managers at EM and Senior EM, and nothing harder or higher (D-535)', () => {
    const em = runnable.filter((r) => r.question.tracks.includes('em')).map((r) => r.question);
    expect(em.length).toBeGreaterThanOrEqual(20);
    for (const q of em) {
      expect(q.difficulty, q.id).not.toBe('hard');
      expect(q.levels.filter((l) => !IC_LEVELS.includes(l)), q.id).toEqual(EM_LEVELS);
    }
    for (const q of coding) expect(q.levels.some((l) => l === 'director' || l === 'sr_director'), q.id).toBe(false);
  });
});

describe('built-in coding bank: every problem is complete (034 FR-005, FR-009, FR-012)', () => {
  it('has a statement with an example, examples, at least 6 hidden tests, constraints, 3 or 4 hints and a reference complexity', () => {
    for (const { question: q, problem: p } of runnable) {
      expect(q.text, q.id).toMatch(/```[\s\S]+->[\s\S]+```/);
      expect(p.examples.length, q.id).toBeGreaterThanOrEqual(1);
      expect(p.hidden.length, q.id).toBeGreaterThanOrEqual(6);
      expect(p.constraints.length, q.id).toBeGreaterThanOrEqual(1);
      expect(p.hints.length, q.id).toBeGreaterThanOrEqual(3);
      expect(p.complexity, q.id).toBeDefined();
      expect(p.signature, q.id).not.toBeNull();
    }
  });

  it('has a signature and starter for all seven languages, each naming the function', () => {
    for (const { question: q, problem: p } of runnable) {
      expect(Object.keys(p.languages), q.id).toEqual([...LANGUAGES]);
      for (const language of LANGUAGES) expect(p.languages[language]!.starter, `${q.id} ${language}`).toContain(p.function);
    }
  });

  it('has exactly one reference solution file per problem with tests', () => {
    expect(references).toEqual(runnable.map((r) => r.question.id).sort());
  });

  it('gives every problem its own title and statement', () => {
    const titles = coding.map((q) => normalized(q.title));
    const texts = coding.map((q) => normalized(q.text));
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
    expect(texts.filter((t, i) => texts.indexOf(t) !== i)).toEqual([]);
  });
});

describe('built-in coding bank: why it is asked and where it comes from (034 FR-006)', () => {
  it('explains every coding question: why it is asked, 3+ signals, 2+ pitfalls, 2+ follow-ups and 1+ reference', () => {
    expect(coding.length).toBeGreaterThanOrEqual(128);
    for (const q of coding) {
      expect(q.whyAsked, q.id).toBeTruthy();
      expect(q.signals.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.pitfalls.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.followUps.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.references.length, q.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('never cites a problem site: no LeetCode pages or problem numbers', () => {
    for (const q of coding) {
      for (const r of q.references) expect(`${r.title} ${r.url ?? ''} ${r.publisher ?? ''}`, q.id).not.toMatch(/leetcode|hackerrank|#\s?\d+|problem \d+/i);
    }
  });
});

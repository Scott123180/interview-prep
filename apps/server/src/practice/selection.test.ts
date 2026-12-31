import type { PracticeSetup, Question } from '@interview-prep/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { BUILT_IN_CONTENT_DIR, type ContentLibrary, createContentLibrary } from '../content/index.ts';
import { questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';
import { planQuestions, type SelectionDeps } from './selection.ts';

const tempDir = useTempDir();
let content: ContentLibrary;

beforeAll(async () => {
  const dir = await tempDir();
  await writeBuiltIn(dir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'C1' }),
    'questions/c2.md': questionMd({ id: 'c2', title: 'C2', levels: ['senior_em'], tags: ['incident'] }),
    'questions/c3.md': questionMd({ id: 'c3', title: 'C3', levels: ['staff'] }),
    'questions/f1.md': questionMd({ id: 'f1', title: 'F1', subcategory: 'failure' }),
    'questions/g1.md': questionMd({ id: 'g1', title: 'G1', category: 'coding', subcategory: 'graphs' }),
    'collections/mixed.yaml': stringify({ name: 'Mixed', questions: ['g1', 'f1', 'c1'] }),
  });
  content = await createContentLibrary({ builtInDir: dir });
});

const base: PracticeSetup = {
  type: 'behavioral',
  level: 'senior_em',
  persona: 'p',
  pushback: 'medium',
  source: { kind: 'category' },
  length: { kind: 'questions', count: 5 },
  feedback: 'end',
};

function deps(overrides: Partial<SelectionDeps> = {}): SelectionDeps {
  return { content, smartFilter: async () => undefined, practiced: async () => new Set(), random: () => 0, ...overrides };
}

const ids = (questions: Question[]) => questions.map((q) => q.id).sort();

describe('planQuestions', () => {
  it('takes the type category at the level: questions with no levels match any level', async () => {
    expect(ids(await planQuestions(base, deps()))).toEqual(['c1', 'c2', 'f1']);
  });

  it('narrows to a subcategory', async () => {
    expect(ids(await planQuestions({ ...base, source: { kind: 'category', subcategory: 'conflict' } }, deps()))).toEqual(['c1', 'c2']);
  });

  it('uses the whole category at the level for random', async () => {
    expect(ids(await planQuestions({ ...base, level: 'staff', source: { kind: 'random' } }, deps()))).toEqual(['c1', 'c3', 'f1']);
  });

  it("uses only a collection's questions in the type's category, at any level", async () => {
    expect(ids(await planQuestions({ ...base, level: 'staff', source: { kind: 'collection', collection: 'mixed' } }, deps()))).toEqual(['c1', 'f1']);
  });

  it('uses the smart Never practiced filter for its id', async () => {
    const smartFilter = async (id: string) => (id === 'smart:never-practiced' ? (q: Pick<Question, 'id'>) => q.id !== 'c1' : undefined);
    expect(ids(await planQuestions({ ...base, source: { kind: 'collection', collection: 'smart:never-practiced' } }, deps({ smartFilter })))).toEqual(['c2', 'c3', 'f1']);
  });

  it('plans exactly one question for a single-question source', async () => {
    expect(ids(await planQuestions({ ...base, source: { kind: 'question', question: 'c3' } }, deps()))).toEqual(['c3']);
  });

  it('puts never-practiced questions first, then the rest shuffled by the random source', async () => {
    const practiced = async () => new Set(['c1', 'c2']);
    const plan = await planQuestions(base, deps({ practiced, random: () => 0.99 }));
    expect(plan[0]!.id).toBe('f1');
    expect(new Set(plan.slice(1).map((q) => q.id))).toEqual(new Set(['c1', 'c2']));
  });

  it('puts the best theme score first for a role, before never practiced (011, D-159)', async () => {
    const themes = [{ name: 'Incidents', keywords: ['incident'], quote: null, setBy: 'you' as const }];
    const practiced = async () => new Set(['c2']);
    const plan = await planQuestions(base, deps({ practiced, themes }));
    expect(plan[0]!.id).toBe('c2');
    const without = await planQuestions(base, deps({ practiced, themes: [] }));
    expect(without.at(-1)!.id).toBe('c2');
  });

  it('caps the plan at the planned count', async () => {
    expect(await planQuestions({ ...base, length: { kind: 'questions', count: 1 } }, deps())).toHaveLength(1);
  });

  it('refuses sources with no matching questions, naming the source field', async () => {
    const cases: PracticeSetup['source'][] = [
      { kind: 'category', subcategory: 'nope' },
      { kind: 'collection', collection: 'missing' },
      { kind: 'question', question: 'missing' },
      { kind: 'question', question: 'g1' },
    ];
    for (const source of cases) {
      await expect(planQuestions({ ...base, source }, deps()), JSON.stringify(source)).rejects.toMatchObject({ status: 422, fields: [{ field: 'source' }] });
    }
  });
});

describe('planQuestions over the built-in coding bank (034 US4, D-535)', () => {
  let bank: ContentLibrary;
  beforeAll(async () => {
    bank = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
  });

  it.each(['em', 'senior_em', 'senior', 'principal'])('plans problems with tests for a coding round at level %s', async (level) => {
    const setup: PracticeSetup = { ...base, type: 'coding', level, feedback: 'hints', length: { kind: 'questions', count: 3 } };
    const plan = await planQuestions(setup, deps({ content: bank }));
    expect(plan).toHaveLength(3);
    for (const q of plan) {
      expect(q.coding, q.id).toBeDefined();
      expect(q.levels, q.id).toContain(level);
    }
  });

  it('plans a problem from a new subcategory (034 FR-002)', async () => {
    const setup: PracticeSetup = { ...base, type: 'coding', level: 'staff', source: { kind: 'category', subcategory: 'heaps' } };
    const plan = await planQuestions(setup, deps({ content: bank }));
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.every((q) => q.subcategory === 'heaps' && q.coding !== undefined)).toBe(true);
  });
});

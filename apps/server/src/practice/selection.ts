import { isCodingType, plannedQuestionCount, type PracticeSetup, type Question, type Theme } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import { invalidSetup } from './errors.ts';
import { themeScore } from './themeScore.ts';

export interface SelectionDeps {
  content: ContentLibrary;
  /** 003's computed collections ("Never practiced"); undefined for file collections. */
  smartFilter(id: string): Promise<((question: Pick<Question, 'id'>) => boolean) | undefined>;
  /** Ids of questions some session already asked (D-041). */
  practiced(): Promise<Set<string>>;
  /** A number in [0, 1), injected so tests are deterministic. */
  random(): number;
  /** The role's confirmed themes (011); none for general practice. */
  themes?: readonly Theme[];
}

const noMatch = (what: string) => invalidSetup('source', `No questions match this choice: ${what}. Pick another source or level.`);

async function fromCollection(setup: PracticeSetup, id: string, deps: SelectionDeps): Promise<Question[]> {
  const smart = await deps.smartFilter(id);
  const inType = deps.content.listQuestions({ category: setup.type });
  const all = inType.ok ? inType.questions : [];
  if (smart) return all.filter(smart);
  const collection = deps.content.snapshot().collections.find((c) => c.id === id);
  if (!collection) throw invalidSetup('source', `There is no collection "${id}".`);
  const listed = deps.content.listQuestions({ collection: id, category: setup.type });
  return listed.ok ? listed.questions : [];
}

function fromQuestion(setup: PracticeSetup, id: string, deps: SelectionDeps): Question[] {
  const question = deps.content.getQuestion(id);
  if (!question) throw invalidSetup('source', `There is no question "${id}".`);
  if (question.category !== setup.type) throw invalidSetup('source', `"${question.title}" is not a question of this interview type.`);
  if (isCodingType(setup.type) && question.coding === undefined) throw invalidSetup('source', `"${question.title}" has no tests yet, so it cannot be a coding round.`);
  return [question];
}

/** The questions the source offers for the type (and level, for category and random); coding rounds only take problems with tests (021). */
async function candidates(setup: PracticeSetup, deps: SelectionDeps): Promise<Question[]> {
  const found = await offered(setup, deps);
  return isCodingType(setup.type) ? found.filter((q) => q.coding !== undefined) : found;
}

async function offered(setup: PracticeSetup, deps: SelectionDeps): Promise<Question[]> {
  const { source } = setup;
  if (source.kind === 'collection') return fromCollection(setup, source.collection, deps);
  if (source.kind === 'question') return fromQuestion(setup, source.question, deps);
  const subcategory = source.kind === 'category' ? source.subcategory : undefined;
  const result = deps.content.listQuestions({ category: setup.type, level: setup.level, ...(subcategory ? { subcategory } : {}) });
  return result.ok ? result.questions : [];
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * The session's questions, up to the planned count: the best theme score first (role sessions,
 * D-159), then never practiced before practiced, then shuffled (research R6). The sort is stable.
 */
export async function planQuestions(setup: PracticeSetup, deps: SelectionDeps): Promise<Question[]> {
  const found = await candidates(setup, deps);
  if (found.length === 0) throw noMatch(setup.source.kind === 'collection' ? `the collection "${setup.source.collection}"` : 'the chosen questions');
  const practiced = await deps.practiced();
  const taxonomy = deps.content.snapshot().taxonomy;
  const score = new Map(found.map((q) => [q.id, themeScore(q, deps.themes ?? [], taxonomy)]));
  const order = shuffled(found, deps.random).sort((a, b) => score.get(b.id)! - score.get(a.id)! || Number(practiced.has(a.id)) - Number(practiced.has(b.id)));
  return order.slice(0, plannedQuestionCount(setup.length));
}

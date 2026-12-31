import type { TrendsView } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { HistoryService } from '../history/index.ts';
import type { PlanService } from '../plan/index.ts';
import { trendsOf } from './compute.ts';

export interface TrendsServiceOptions {
  content: ContentLibrary;
  history: Pick<HistoryService, 'facts'>;
  /** The day and the readiness rows (012); readiness stays computed only there. */
  plans: Pick<PlanService, 'view'>;
}

/** History's Trends tab (specs/022-trends/contracts/api.md): read-only, no AI, no file. */
export function createTrendsService(options: TrendsServiceOptions) {
  const { content, history, plans } = options;
  async function view(): Promise<TrendsView> {
    const [planView, facts] = await Promise.all([plans.view(), history.facts()]);
    const snapshot = content.snapshot();
    const subcategories = new Map(snapshot.taxonomy.categories.flatMap((c) => c.subcategories.map((s) => [s.id, s.name] as const)));
    const patternOf = (question: string) => {
      const sub = snapshot.questionsById.get(question)?.subcategory;
      return sub === undefined ? undefined : { id: sub, name: subcategories.get(sub) ?? sub };
    };
    const trends = trendsOf({ today: planView.today, facts, categories: snapshot.taxonomy.categories, readiness: planView.plan?.readiness ?? [], patternOf });
    return { library: content.roots().libraryDir !== undefined, ...trends };
  }
  return { view };
}

export type TrendsService = ReturnType<typeof createTrendsService>;

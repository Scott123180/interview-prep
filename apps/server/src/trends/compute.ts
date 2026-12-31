import {
  addDays,
  changeOf,
  type DeliveryTrend,
  FILLERS_STEADY,
  FOUNDATION,
  type ItemTrend,
  PACE_STEADY,
  type ReadinessView,
  SCORE_STEADY,
  START_STEADY,
  type SoloTrend,
  type StartTrend,
  summarizeDelivery,
  TREND_WINDOW_DAYS,
  type TrendsView,
  type TypeTrend,
  WEAKEST_ITEMS,
} from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';

/** History's Trends tab, computed on read (specs/022-trends/research.md R2-R4). Pure. */

export interface TrendsInput {
  today: string;
  facts: readonly SessionFact[];
  categories: readonly { id: string; name: string }[];
  readiness: readonly ReadinessView[];
  /** A problem's pattern (its coding subcategory), for the solo card (036). */
  patternOf?: (question: string) => { id: string; name: string } | undefined;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const newestFirst = (a: SessionFact, b: SessionFact) => b.started.localeCompare(a.started);

/** The last 30 days (today − 30 to today) and the 30 days before; running sessions are left out. */
export function windowsOf(today: string, facts: readonly SessionFact[]) {
  const from = addDays(today, -TREND_WINDOW_DAYS);
  const before = addDays(today, -2 * TREND_WINDOW_DAYS);
  const done = facts.filter((f) => f.status !== 'active');
  return {
    from,
    current: done.filter((f) => f.day >= from && f.day <= today),
    earlier: done.filter((f) => f.day >= before && f.day < from),
  };
}

/** One row per type with a graded session: taxonomy order, then unknown types by id. */
export function typeTrends(current: readonly SessionFact[], categories: TrendsInput['categories'], readiness: readonly ReadinessView[]): TypeTrend[] {
  const scores = new Map<string, number[]>();
  for (const f of current) if (f.score !== null) scores.set(f.type, [...(scores.get(f.type) ?? []), f.score]);
  const order = (type: string) => {
    const i = categories.findIndex((c) => c.id === type);
    return i < 0 ? categories.length : i;
  };
  return [...scores.keys()]
    .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
    .map((type) => ({
      type,
      name: categories.find((c) => c.id === type)?.name ?? type,
      mean: round1(mean(scores.get(type)!)),
      sessions: scores.get(type)!.length,
      readiness: readiness.find((r) => r.layer === FOUNDATION && r.round === null && r.category === type) ?? null,
    }));
}

/** Rubric item scores pooled by id, each named from its newest session. */
function itemMeans(facts: readonly SessionFact[]): Map<string, { name: string; mean: number }> {
  const pooled = new Map<string, { name: string; scores: number[] }>();
  for (const f of [...facts].sort(newestFirst)) {
    for (const d of f.dimensions) {
      const item = pooled.get(d.id) ?? { name: d.name, scores: [] };
      item.scores.push(d.score);
      pooled.set(d.id, item);
    }
  }
  return new Map([...pooled].map(([id, item]) => [id, { name: item.name, mean: round1(mean(item.scores)) }]));
}

/** The lowest rubric items of the window, ties by name, with their change against the earlier window. */
export function weakestItems(current: readonly SessionFact[], earlier: readonly SessionFact[]): ItemTrend[] {
  const before = itemMeans(earlier);
  return [...itemMeans(current)]
    .sort(([, a], [, b]) => a.mean - b.mean || a.name.localeCompare(b.name))
    .slice(0, WEAKEST_ITEMS)
    .map(([id, item]) => {
      const previous = before.get(id)?.mean ?? null;
      return { id, name: item.name, mean: item.mean, previous, change: changeOf(item.mean, previous, SCORE_STEADY) };
    });
}

/** Fillers per minute and words per minute over the window's voice answers (016's totals). */
function rates(facts: readonly SessionFact[]) {
  const summary = summarizeDelivery(facts.flatMap((f) => f.delivery));
  const timed = summary.seconds > 0;
  return { summary, fillers: timed ? summary.fillersPerMinute : null, wpm: timed ? summary.wpm : null };
}

/** The delivery tiles, or null without a voice answer in the window. */
export function deliveryTrend(current: readonly SessionFact[], earlier: readonly SessionFact[]): DeliveryTrend | null {
  const now = rates(current);
  if (now.summary.answers === 0) return null;
  const before = rates(earlier);
  return {
    answers: now.summary.answers,
    averageSeconds: Math.round(now.summary.seconds / now.summary.answers),
    fillersPerMinute: now.fillers,
    previousFillersPerMinute: before.fillers,
    fillersChange: changeOf(now.fillers, before.fillers, FILLERS_STEADY),
    wpm: now.wpm,
    previousWpm: before.wpm,
    paceChange: changeOf(now.wpm, before.wpm, PACE_STEADY),
  };
}

/** The mean time to start over the facts' timed answers, one decimal; null without any. */
function meanStart(facts: readonly SessionFact[]): { answers: number; mean: number | null } {
  const all = facts.flatMap((f) => f.starts);
  return { answers: all.length, mean: all.length > 0 ? round1(mean(all)) : null };
}

/** The Time to start tile (026), or null without a timed answer in the window. */
export function startTrend(current: readonly SessionFact[], earlier: readonly SessionFact[]): StartTrend | null {
  const now = meanStart(current);
  if (now.mean === null) return null;
  const before = meanStart(earlier).mean;
  return { answers: now.answers, averageSeconds: now.mean, previousAverageSeconds: before, change: changeOf(now.mean, before, START_STEADY) };
}

const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
};

/** Solved problems by pattern, in order of most solved, then name. */
function solvedByPattern(solved: readonly NonNullable<SessionFact['solo']>[], patternOf: NonNullable<TrendsInput['patternOf']>): SoloTrend['byPattern'] {
  const counts = new Map<string, { id: string; name: string; problems: Set<string> }>();
  for (const s of solved) {
    const pattern = patternOf(s.question) ?? { id: 'other', name: 'Other' };
    const entry = counts.get(pattern.id) ?? { ...pattern, problems: new Set<string>() };
    entry.problems.add(s.question);
    counts.set(pattern.id, entry);
  }
  return [...counts.values()].map((c) => ({ id: c.id, name: c.name, solved: c.problems.size })).sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name));
}

/** The solo card (036, FR-043), or null without a solo attempt in the window. */
export function soloTrend(current: readonly SessionFact[], patternOf: NonNullable<TrendsInput['patternOf']>): SoloTrend | null {
  const attempts = current.flatMap((f) => (f.solo ? [f.solo] : []));
  if (attempts.length === 0) return null;
  const solved = attempts.filter((a) => a.solved);
  const submitted = attempts.filter((a) => a.submitted);
  const times = solved.flatMap((a) => (a.solveMs === null ? [] : [a.solveMs]));
  return {
    attempts: attempts.length,
    solved: new Set(solved.map((a) => a.question)).size,
    byPattern: solvedByPattern(solved, patternOf),
    firstSubmitRate: submitted.length > 0 ? round1(submitted.filter((a) => a.firstSubmit).length / submitted.length * 10) / 10 : null,
    medianSolveMs: times.length > 0 ? median(times) : null,
    hintsPerSolve: solved.length > 0 ? round1(mean(solved.map((a) => a.hints))) : null,
  };
}

/** The Trends view for the day (without the library flag, which the service adds). */
export function trendsOf(input: TrendsInput): Omit<TrendsView, 'library'> {
  const { from, current, earlier } = windowsOf(input.today, input.facts);
  return {
    today: input.today,
    from,
    types: typeTrends(current, input.categories, input.readiness),
    weakest: weakestItems(current, earlier),
    delivery: deliveryTrend(current, earlier),
    start: startTrend(current, earlier),
    solo: soloTrend(current, input.patternOf ?? (() => undefined)),
  };
}

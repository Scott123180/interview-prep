import { addDays, daysBetween, FOUNDATION, type ItemView, LATER_TYPES, type PlanKind, PICK_LIMITS, type PickSource, practiceParams, roundType, roundTypes, upcomingRounds, type Weekday } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';
import type { PickContext } from './context.ts';

/** One possible next practice (data-model.md Candidate), before scoring. */
export interface Candidate {
  key: string;
  source: PickSource;
  title: string;
  kind: PlanKind;
  minutes: number | null;
  /** The practice type (a taxonomy category id), when known. */
  type: string | null;
  /** `foundation` or the role slug it serves. */
  layer: string;
  also: readonly string[];
  /** The round it serves, by name, and its date when the role dates it. */
  roundName: string | null;
  round: { name: string; date: string } | null;
  planItem: string | null;
  day: Weekday | null;
  practice: Record<string, string>;
  dimension: { name: string; score: number; day: string } | null;
  /** A story candidate (019): days since last rehearsed (null: never), or the competency with no story. */
  story?: { days: number | null } | { gap: string } | undefined;
  /** Where Start goes instead of Practice (019). */
  start?: string | undefined;
}

const practicable = (type: string | null | undefined): type is string => typeof type === 'string' && LATER_TYPES[type] === undefined;
const base = { also: [], roundName: null, round: null, planItem: null, day: null, dimension: null, minutes: null } as const;

function datedRound(ctx: PickContext, slug: string, name: string | null): Candidate['round'] {
  const round = ctx.roles.find((r) => r.slug === slug)?.rounds.find((r) => r.name === name);
  return round?.date ? { name: round.name, date: round.date } : null;
}

function fromItem(ctx: PickContext, item: ItemView): Candidate | null {
  const type = item.category ?? ctx.catalog.questions.find((q) => q.id === item.question)?.category ?? null;
  const active = item.layer === FOUNDATION || ctx.plan.layers.some((l) => l.id === item.layer && l.roleState === 'active');
  const practice = practiceParams(item);
  if (item.status !== 'todo' || !practicable(type) || !active || !practice) return null;
  return {
    key: `item:${item.id}`, source: 'plan', title: item.title, kind: item.kind, minutes: item.minutes, type, layer: item.layer, also: item.also,
    roundName: item.round, round: datedRound(ctx, item.layer, item.round), planItem: item.id, day: item.day, practice, dimension: null,
    // A story item's Start goes where the plan's own link goes (D-310): its story, else the story bank.
    ...(item.kind === 'story' ? { start: item.story ? `/story-bank/${encodeURIComponent(item.story)}` : '/story-bank' } : {}),
  };
}

/** (a) This week's to-do plan items that can be practiced now. */
export function planCandidates(ctx: PickContext): Candidate[] {
  const items = ctx.plan.weeks.find((w) => w.current)?.items ?? [];
  return items.flatMap((item) => fromItem(ctx, item) ?? []);
}

/** (c) Dated rounds of active roles in the next 14 days, unless a to-do item already covers them. */
export function roundCandidates(ctx: PickContext, covered: readonly Candidate[]): Candidate[] {
  const last = addDays(ctx.today, PICK_LIMITS.horizonDays);
  return ctx.roles.flatMap((role) =>
    upcomingRounds(role.rounds, ctx.today)
      .filter((r) => r.date !== null && r.date <= last && !covered.some((c) => c.layer === role.slug && c.roundName === r.name))
      .flatMap((r): Candidate[] => {
        const named = roundTypes(r.name, ctx.catalog.categories, LATER_TYPES);
        if (named.length > 0 && named.every((t) => t.later)) return [];
        const type = roundType(r.name, ctx.catalog.categories, LATER_TYPES)?.id ?? null;
        return [{ ...base, key: `round:${role.slug}:${r.name}`, source: 'round', title: `Practice for ${role.company}: ${r.name}`, kind: 'mock', type, layer: role.slug, roundName: r.name, round: { name: r.name, date: r.date! }, practice: { role: role.slug, round: r.name } }];
      }),
  );
}

/** The newest graded sessions of the last 30 days, newest first. */
function recentGraded(ctx: PickContext): SessionFact[] {
  const since = addDays(ctx.today, -PICK_LIMITS.recentDays);
  return ctx.facts
    .filter((f) => f.score !== null && f.status !== 'active' && f.day >= since && f.day <= ctx.today)
    .sort((a, b) => b.started.localeCompare(a.started))
    .slice(0, PICK_LIMITS.recentGraded);
}

/** (b) Weak rubric dimensions: the latest score per type and dimension, 2 or lower. */
export function dimensionCandidates(ctx: PickContext): Candidate[] {
  const seen = new Set<string>();
  const active = new Set(ctx.roles.map((r) => r.slug));
  return recentGraded(ctx).flatMap((f) =>
    f.dimensions.flatMap((d): Candidate[] => {
      const key = `dimension:${f.type}:${d.id}`;
      if (seen.has(key)) return [];
      seen.add(key);
      if (d.score > PICK_LIMITS.weakScore || !practicable(f.type)) return [];
      const role = f.role !== null && active.has(f.role) ? f.role : null;
      const typeName = ctx.catalog.categories.find((c) => c.id === f.type)?.name ?? f.type;
      const practice: Record<string, string> = role ? { role, round: '', type: f.type } : { type: f.type };
      return [{ ...base, key, source: 'dimension', title: `${typeName} drill: ${d.name}`, kind: 'drill', type: f.type, layer: role ?? FOUNDATION, practice, dimension: { name: d.name, score: d.score, day: f.day } }];
    }),
  );
}

/** (d) The first never-practiced question (by id) of each weak category. */
export function questionCandidates(ctx: PickContext, dimensions: readonly Candidate[]): Candidate[] {
  const weak = new Set([...ctx.plan.readiness.filter((r) => r.label === 'needs-work' || r.label === 'almost').map((r) => r.category), ...dimensions.map((d) => d.type)]);
  const practiced = new Set(ctx.facts.flatMap((f) => f.questions));
  return ctx.catalog.categories
    .filter((c) => weak.has(c.id) && practicable(c.id))
    .flatMap((c): Candidate[] => {
      const question = ctx.catalog.questions.filter((q) => q.category === c.id && !practiced.has(q.id)).sort((a, b) => a.id.localeCompare(b.id))[0];
      return question ? [{ ...base, key: `question:${question.id}`, source: 'question', title: question.title, kind: 'drill', type: c.id, layer: FOUNDATION, practice: { question: question.id } }] : [];
    });
}

const STALE_AFTER = 14;
const storyBase = { ...base, source: 'story', kind: 'story', type: null, layer: FOUNDATION } as const;

/** The story that most needs rehearsing: never rehearsed first, else the longest ago (14+ days); ties by title. */
function staleStory(ctx: PickContext): Candidate[] {
  const aged = (ctx.stories?.stories ?? [])
    .map((s) => ({ s, days: s.lastRehearsed ? daysBetween(s.lastRehearsed, ctx.today) : null }))
    .filter((x) => x.days === null || x.days >= STALE_AFTER)
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity) || a.s.title.localeCompare(b.s.title));
  const first = aged[0];
  if (!first) return [];
  const path = `/story-bank/${encodeURIComponent(first.s.slug)}`;
  return [{ ...storyBase, key: `story:${first.s.slug}`, title: `Rehearse “${first.s.title}”`, practice: { story: first.s.slug }, story: { days: first.days }, start: path }];
}

/** The first competency with no story. */
function gapStory(ctx: PickContext): Candidate[] {
  const gap = ctx.stories?.gaps[0];
  if (!gap) return [];
  const path = `/story-bank/new?${new URLSearchParams({ competency: gap.id }).toString()}`;
  return [{ ...storyBase, key: `gap:${gap.id}`, title: `Write a story for ${gap.name}`, practice: { gap: gap.id }, story: { gap: gap.name }, start: path }];
}

/** (e) The story bank (019, D-311): the stalest story and the first coverage gap. */
export function storyCandidates(ctx: PickContext): Candidate[] {
  return [...staleStory(ctx), ...gapStory(ctx)];
}

/** Every candidate, in source order (research R2). */
export function candidatesOf(ctx: PickContext): Candidate[] {
  const plan = planCandidates(ctx);
  const dimensions = dimensionCandidates(ctx);
  return [...plan, ...roundCandidates(ctx, plan), ...dimensions, ...questionCandidates(ctx, dimensions), ...storyCandidates(ctx)];
}

export const daysUntil = (today: string, day: string) => daysBetween(today, day);

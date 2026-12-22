import { type Parts, PICK_BASE, PICK_LIMITS, PICK_SOURCES, type PlanBody, type ReadinessLabel, WEEKDAYS, weakestReadiness, weekdayOf } from '@interview-prep/shared';
import { type Candidate, candidatesOf, daysUntil } from './candidates.ts';
import type { PickContext } from './context.ts';
import { reasonsOf } from './reasons.ts';
import { countsTowardFoundation, readinessRows } from './readinessRows.ts';

/** The scoring formula (research R2, D-195). Every part is named so it can be stored and explained. */

export interface ScoreContext {
  /** The type of the newest finished session (variety). */
  latestType: string | null;
  /** The foundation's share of this week's done minutes is below the floor. */
  belowFloor: boolean;
}

export interface Ranked extends Candidate {
  parts: Parts;
  score: number;
  reasons: string[];
}

const READINESS_POINTS: Readonly<Record<ReadinessLabel, number>> = { 'needs-work': 12, 'not-measured': 8, almost: 6, 'on-track': 0 };
const BALANCE = 15;
const VARIETY = -10;

function belowFloor(plan: PlanBody): boolean {
  const done = (plan.weeks.find((w) => w.current)?.items ?? []).filter((i) => i.status === 'done');
  const total = done.reduce((sum, i) => sum + i.minutes, 0);
  const foundation = done.filter(countsTowardFoundation).reduce((sum, i) => sum + i.minutes, 0);
  return (total === 0 ? 0 : (foundation * 100) / total) < plan.rules.foundationFloor;
}

export function scoreContext(ctx: PickContext): ScoreContext {
  const finished = ctx.facts.filter((f) => f.status !== 'active' && f.answered).sort((a, b) => b.started.localeCompare(a.started));
  return { latestType: finished[0]?.type ?? null, belowFloor: belowFloor(ctx.plan) };
}

function dayPart(c: Candidate, today: string): number {
  if (c.source !== 'plan') return 0;
  if (c.day === null) return 5;
  const offset = WEEKDAYS.indexOf(c.day) - WEEKDAYS.indexOf(weekdayOf(today));
  return offset === 0 ? 15 : offset < 0 ? 10 : 0;
}

function roundPart(c: Candidate, today: string): number {
  if (!c.round) return 0;
  const days = daysUntil(today, c.round.date);
  return days >= 0 && days <= PICK_LIMITS.horizonDays ? (PICK_LIMITS.horizonDays + 1 - days) * 3 : 0;
}

const STALE_MAX = 10;
const GAP = 8;

/** Never rehearsed: 10; rehearsed 14+ days ago: min(10, floor((days − 14) / 3) + 5) (D-311). */
function stalePart(c: Candidate): number {
  if (!c.story || !('days' in c.story)) return 0;
  const { days } = c.story;
  return days === null ? STALE_MAX : Math.min(STALE_MAX, Math.floor((days - 14) / 3) + 5);
}

/** The named parts of a candidate's score; zero parts are left out. */
export function partsOf(c: Candidate, sc: ScoreContext, ctx: PickContext): Parts {
  const weakest = weakestReadiness(readinessRows(c, ctx.plan.readiness));
  const all: Parts = {
    base: PICK_BASE[c.source],
    day: dayPart(c, ctx.today),
    round: roundPart(c, ctx.today),
    readiness: weakest ? READINESS_POINTS[weakest.label] : 0,
    dimension: c.dimension ? (3 - c.dimension.score) * 10 : 0,
    balance: c.source === 'plan' && sc.belowFloor && countsTowardFoundation(c) ? BALANCE : 0,
    variety: c.type !== null && c.type === sc.latestType ? VARIETY : 0,
    stale: stalePart(c),
    gap: c.story && 'gap' in c.story ? GAP : 0,
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== 0)) as Parts;
}

const sumOf = (parts: Parts) => Object.values(parts).reduce((sum, v) => sum + (v ?? 0), 0);
const prefillKey = (c: Candidate) => JSON.stringify(Object.entries(c.practice).sort(([a], [b]) => a.localeCompare(b)));
const byRank = (a: Ranked, b: Ranked) => b.score - a.score || PICK_SOURCES.indexOf(a.source) - PICK_SOURCES.indexOf(b.source) || a.key.localeCompare(b.key);

/** Candidates leading to the same practice become one: the better one, with the other's reasons added (FR-004). */
function merge(ranked: readonly Ranked[]): Ranked[] {
  const kept = new Map<string, Ranked>();
  for (const r of ranked) {
    const key = prefillKey(r);
    const first = kept.get(key);
    if (!first) kept.set(key, r);
    else kept.set(key, { ...first, reasons: [...new Set([...first.reasons, ...r.reasons])].slice(0, PICK_LIMITS.reasons) });
  }
  return [...kept.values()];
}

/** Every candidate scored, merged and ordered best first (FR-001–FR-005). */
export function rank(ctx: PickContext): Ranked[] {
  const sc = scoreContext(ctx);
  const scored = candidatesOf(ctx).map((c) => {
    const parts = partsOf(c, sc, ctx);
    return { ...c, parts, score: sumOf(parts), reasons: reasonsOf(c, parts, ctx) };
  });
  return merge(scored.sort(byRank)).sort(byRank);
}

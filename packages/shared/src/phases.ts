import { z } from 'zod';
import type { SessionLength } from './practiceApi.ts';

/** Phases with timeboxes shared by round kinds (020 system design, 021 coding; research R6). */

export interface PhaseDef<Id extends string = string> {
  id: Id;
  name: string;
  /** The timebox for a session of the round's base minutes. */
  minutes: number;
}

export interface RoundPhaseChange<Id extends string = string> {
  phase: Id;
  /** Elapsed session time (pauses excluded) when the phase became current. */
  atMs: number;
}

export const PHASE_STATES = ['current', 'done', 'skipped', 'upcoming'] as const;
export type PhaseState = (typeof PHASE_STATES)[number];

/** One phase as the screens show it. */
export interface PhaseView<Id extends string = string> {
  id: Id;
  name: string;
  budgetMs: number;
  usedMs: number;
  state: PhaseState;
}

export const phaseViewSchema = <T extends z.ZodType<string>>(id: T) =>
  z.object({ id, name: z.string(), budgetMs: z.number().int().min(0), usedMs: z.number().int().min(0), state: z.enum(PHASE_STATES) });

/** Each phase's timebox: the base scaled to the session minutes, in whole seconds (020 research R5). */
export function roundBudgetsMs<Id extends string>(defs: readonly PhaseDef<Id>[], baseMinutes: number, length: SessionLength): Map<Id, number> {
  const scale = length.kind === 'minutes' ? length.minutes / baseMinutes : 1;
  return new Map(defs.map((p) => [p.id, Math.round(p.minutes * scale * 60) * 1000]));
}

/** Time spent in each phase: the sum of its segments, the last one running to `elapsedMs`. */
export function roundUsage<Id extends string>(defs: readonly PhaseDef<Id>[], timeline: readonly RoundPhaseChange<Id>[], elapsedMs: number): Map<Id, number> {
  const usage = new Map<Id, number>(defs.map((p) => [p.id, 0]));
  timeline.forEach((entry, i) => {
    const end = timeline[i + 1]?.atMs ?? elapsedMs;
    usage.set(entry.phase, (usage.get(entry.phase) ?? 0) + Math.max(0, end - entry.atMs));
  });
  return usage;
}

/** Every phase with its timebox, time used and state (current, done, skipped, upcoming). */
export function roundPhases<Id extends string>(defs: readonly PhaseDef<Id>[], baseMinutes: number, timeline: readonly RoundPhaseChange<Id>[], elapsedMs: number, length: SessionLength): PhaseView<Id>[] {
  const index = (id: Id) => defs.findIndex((p) => p.id === id);
  const current = timeline.at(-1)?.phase ?? defs[0]!.id;
  const visited = new Set(timeline.map((t) => t.phase));
  const furthest = Math.max(...[...visited].map(index), index(current));
  const budgets = roundBudgetsMs(defs, baseMinutes, length);
  const usage = roundUsage(defs, timeline, elapsedMs);
  return defs.map((p, i) => {
    const state: PhaseState = p.id === current ? 'current' : visited.has(p.id) ? 'done' : i < furthest ? 'skipped' : 'upcoming';
    return { id: p.id, name: p.name, budgetMs: budgets.get(p.id)!, usedMs: Math.round(usage.get(p.id)!), state };
  });
}

/** The phase after `id`, or null after the last one. */
export function phaseAfter<Id extends string>(defs: readonly PhaseDef<Id>[], id: Id): Id | null {
  return defs[defs.findIndex((p) => p.id === id) + 1]?.id ?? null;
}

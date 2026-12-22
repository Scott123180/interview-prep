import { firstWordStart } from './phrases.ts';

/**
 * Round names → interview type and interviewer persona (research R4, D-153). A category is named
 * by its name, its id and its optional `rounds` words; a persona by its name and `rounds` words.
 * The earliest match in the round name wins.
 */

export interface RoundCategory {
  id: string;
  name: string;
  rounds?: readonly string[] | undefined;
}

export interface RoundTypeMatch {
  id: string;
  name: string;
  /** The milestone the type arrives in, when it cannot be practiced yet. */
  later?: string;
}

const phrasesOf = (item: RoundCategory) => [item.name, item.id, ...(item.rounds ?? [])];

function byPosition<T extends RoundCategory>(round: string, items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, at: firstWordStart(round, phrasesOf(item)) }))
    .filter((m) => m.at !== -1)
    .sort((a, b) => a.at - b.at)
    .map((m) => m.item);
}

/** Every type the round names, earliest first. */
export function roundTypes(round: string, categories: readonly RoundCategory[], later: Readonly<Record<string, string>>): RoundTypeMatch[] {
  return byPosition(round, categories).map(({ id, name }) => (later[id] ? { id, name, later: later[id] } : { id, name }));
}

/** The earliest type the round names that can be practiced now, or null. */
export function roundType(round: string, categories: readonly RoundCategory[], later: Readonly<Record<string, string>>): RoundTypeMatch | null {
  return roundTypes(round, categories, later).find((t) => !t.later) ?? null;
}

/** The id of the interviewer persona the round names earliest, or null. */
export function roundPersona(round: string, personas: readonly RoundCategory[]): string | null {
  return byPosition(round, personas)[0]?.id ?? null;
}

export interface RoundLike {
  name: string;
  date: string | null;
  done: boolean;
}

/** Rounds not done, dated today or later (dated first, by date) or undated. */
export function upcomingRounds<T extends RoundLike>(rounds: readonly T[], today: string): T[] {
  const open = rounds.filter((r) => !r.done && (r.date === null || r.date >= today));
  const dated = open.filter((r) => r.date !== null).sort((a, b) => a.date!.localeCompare(b.date!));
  return [...dated, ...open.filter((r) => r.date === null)];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day of `now`, `YYYY-MM-DD` (what "upcoming" is measured from). */
export function localDay(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

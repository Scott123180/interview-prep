import { z } from 'zod';
import { EntityIdSchema, LevelIdSchema, type StandardLoopRound } from './content.ts';
import type { Persona } from './contentApi.ts';
import { BASE_CODING_MINUTES, isCodingType } from './coding.ts';
import { BASE_DESIGN_MINUTES, isDesignType } from './design.ts';
import { HIRING_SIGNALS, type HiringSignal, HiringSignalSchema } from './feedback.ts';
import { AnswerBySchema, LOOP_MAX_ROUNDS, type LoopLink, SESSION_STATUSES, SessionLengthSchema, type SessionLength, SessionViewSchema } from './practiceApi.ts';
import { type RoundCategory, type RoundLike, roundPersona, roundType, upcomingRounds } from './practiceForRole.ts';
import { FileLengthSchema } from './sessionFile.ts';

/** Full loops (specs/023-full-loop/data-model.md). */

export const FULL_LOOP = 'full-loop';
const ROUND_NAME_MAX = 80;

const RoundName = z.string().trim().min(1, 'Must not be empty.').max(ROUND_NAME_MAX, `Use at most ${ROUND_NAME_MAX} characters.`);
const RoundType = EntityIdSchema.refine((t) => t !== FULL_LOOP, 'A round cannot itself be a full loop.');
const rounds = <T extends z.ZodType>(round: T) => z.array(round).min(1, 'A loop needs at least one round.').max(LOOP_MAX_ROUNDS, `A loop has at most ${LOOP_MAX_ROUNDS} rounds.`);

/** The role's round a loop round comes from, when one role round lists several interviews (D-387). */
const RoleRound = z.string().trim().min(1, 'Must not be empty.').max(ROUND_NAME_MAX, `Use at most ${ROUND_NAME_MAX} characters.`);

export const LoopRoundRequestSchema = z.object({ name: RoundName, type: RoundType, persona: EntityIdSchema, roleRound: RoleRound.optional() });
export type LoopRoundRequest = z.infer<typeof LoopRoundRequestSchema>;

/** POST /api/loops. */
export const LoopRequestSchema = z.object({
  level: LevelIdSchema,
  length: SessionLengthSchema,
  answerBy: AnswerBySchema.optional(),
  interviewerVoice: z.boolean().optional(),
  /** Open round 1 with small talk (028). */
  smallTalk: z.boolean().optional(),
  role: z.object({ slug: EntityIdSchema }).optional(),
  rounds: rounds(LoopRoundRequestSchema),
});
export type LoopRequest = z.infer<typeof LoopRequestSchema>;

/** `loops/<id>.yaml` (contracts/files.md). */
export const LoopFileSchema = z.object({
  id: EntityIdSchema,
  created: z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-30T09:00:00.000Z.' }),
  role: EntityIdSchema.optional(),
  level: LevelIdSchema,
  length: FileLengthSchema,
  answer_by: AnswerBySchema.optional(),
  interviewer_voice: z.boolean().optional(),
  /** Round 1 opens with small talk (028). */
  small_talk: z.boolean().optional(),
  rounds: rounds(z.object({ name: RoundName, type: RoundType, persona: EntityIdSchema, role_round: RoleRound.optional(), session: EntityIdSchema.optional() })),
});
export type LoopFile = z.infer<typeof LoopFileSchema>;

const Named = z.object({ id: z.string(), name: z.string() });
export const LOOP_ROUND_STATUSES = ['not-started', ...SESSION_STATUSES] as const;
export type LoopRoundStatus = (typeof LOOP_ROUND_STATUSES)[number];

export const LoopRoundViewSchema = z.object({
  number: z.number().int().min(1),
  name: z.string(),
  type: Named,
  persona: Named,
  /** Null for a question-count length. */
  minutes: z.number().int().min(1).nullable(),
  session: z.string().nullable(),
  status: z.enum(LOOP_ROUND_STATUSES),
  report: z.object({ signal: HiringSignalSchema, score: z.number().nullable() }).nullable(),
  /** Ended, answered and not graded yet: Grade the loop grades it. A round ended before any answer has nothing to grade. */
  gradable: z.boolean(),
});
export type LoopRoundView = z.infer<typeof LoopRoundViewSchema>;

export const LoopDebriefSchema = z.object({ signal: HiringSignalSchema, strongest: z.number().int().nullable(), weakest: z.number().int().nullable() });
export type LoopDebrief = z.infer<typeof LoopDebriefSchema>;

/** GET /api/loops/:id. */
export const LoopViewSchema = z.object({
  id: z.string(),
  file: z.string(),
  title: z.string(),
  role: z.object({ slug: z.string(), name: z.string() }).nullable(),
  level: Named,
  createdAt: z.string(),
  rounds: z.array(LoopRoundViewSchema),
  next: z.number().int().nullable(),
  running: z.number().int().nullable(),
  finished: z.boolean(),
  debrief: LoopDebriefSchema.nullable(),
});
export type LoopView = z.infer<typeof LoopViewSchema>;

/** POST /api/loops and POST /api/loops/:id/next: the loop and the round just started. */
export const LoopStartedSchema = z.object({ loop: LoopViewSchema, session: SessionViewSchema });
export type LoopStarted = z.infer<typeof LoopStartedSchema>;

export const LOOP_DEFAULT_MINUTES = 45;

/** A system design or coding round is timed by phase: a question count becomes its 45-minute base (020, 021). */
export function roundLength(type: string, length: SessionLength): SessionLength {
  const base = isDesignType(type) ? BASE_DESIGN_MINUTES : isCodingType(type) ? BASE_CODING_MINUTES : undefined;
  return base !== undefined && length.kind === 'questions' ? { kind: 'minutes', minutes: base as 45 } : length;
}

export const loopRoundLabel = (link: LoopLink) => `Loop round ${link.round} of ${link.of}`;

const rank = (signal: HiringSignal) => HIRING_SIGNALS.indexOf(signal);
const LEAN_NO = rank('lean-no');

function extreme(rounds: readonly { number: number; score: number | null }[], better: (a: number, b: number) => boolean): number | null {
  let best: { number: number; score: number } | null = null;
  for (const r of rounds) if (r.score !== null && (best === null || better(r.score, best.score))) best = { number: r.number, score: r.score };
  return best?.number ?? null;
}

/** The debrief once every round has a report (research R6, D-377); null before. */
export function loopDebrief(rounds: readonly { number: number; report: { signal: HiringSignal; score: number | null } | null }[]): LoopDebrief | null {
  if (rounds.length === 0 || rounds.some((r) => r.report === null)) return null;
  const graded = rounds.map((r) => ({ number: r.number, ...r.report! }));
  const ranks = graded.map((r) => rank(r.signal)).sort((a, b) => a - b);
  const median = ranks[Math.floor((ranks.length - 1) / 2)]!;
  const capped = ranks[0] === rank('strong-no') ? Math.min(median, LEAN_NO) : median;
  return { signal: HIRING_SIGNALS[capped]!, strongest: extreme(graded, (a, b) => a > b), weakest: extreme(graded, (a, b) => a < b) };
}

/** A round of the loop being planned in the form; `type: null` means left out. */
export interface PlannedRound {
  name: string;
  type: string | null;
  persona: string;
  /** The role's round this one is part of, when that round lists several interviews (D-387). */
  roleRound?: string;
}

export interface LoopPlanContext {
  categories: readonly RoundCategory[];
  personas: readonly Pick<Persona, 'id' | 'name' | 'kind' | 'rounds' | 'role'>[];
  /** Types that cannot be practiced yet (LATER_TYPES). */
  later: Readonly<Record<string, string>>;
  roleSlug?: string | undefined;
}

const PREFERRED_PERSONA = 'hiring-manager';

/** Interviewers allowed for the role: general ones, and research personas of this role only (D-291). */
const allowed = (ctx: LoopPlanContext) => ctx.personas.filter((p) => p.kind === 'interviewer' && (p.role === undefined || p.role === ctx.roleSlug));

function defaultPersona(ctx: LoopPlanContext): string {
  const offered = allowed(ctx);
  const own = ctx.roleSlug === undefined ? undefined : offered.find((p) => p.role === ctx.roleSlug);
  const general = offered.filter((p) => p.role === undefined);
  return (own ?? general.find((p) => p.id === PREFERRED_PERSONA) ?? general[0] ?? offered[0])?.id ?? '';
}

const availableTypes = (ctx: LoopPlanContext) => ctx.categories.filter((c) => c.id !== FULL_LOOP && !ctx.later[c.id]);

/** A role round listing several interviews ("Onsite: values, system design, coding") split into one name each (D-387). */
function interviewsOf(name: string, ctx: LoopPlanContext): string[] {
  const colon = name.indexOf(':');
  const prefix = colon > 0 ? name.slice(0, colon).trim() : '';
  const parts = (colon > 0 ? name.slice(colon + 1) : name).split(',').map((p) => p.trim()).filter(Boolean);
  const typed = parts.filter((p) => roundType(p, availableTypes(ctx), ctx.later) !== null);
  if (parts.length < 2 || typed.length < 2) return [name];
  return parts.map((p) => (prefix ? `${prefix}: ${p}` : p).slice(0, ROUND_NAME_MAX));
}

/** The loop of a role: its upcoming rounds, typed and given an interviewer by name (research R2). */
export function roleLoopRounds(roundsOf: readonly RoundLike[], today: string, ctx: LoopPlanContext): { rounds: PlannedRound[]; extra: number } {
  const fallback = defaultPersona(ctx);
  const all = upcomingRounds(roundsOf, today).flatMap((r) => {
    const names = interviewsOf(r.name, ctx);
    return names.map((name) => ({
      name,
      type: roundType(name, availableTypes(ctx), ctx.later)?.id ?? null,
      persona: roundPersona(name, allowed(ctx)) ?? roundPersona(r.name, allowed(ctx)) ?? fallback,
      ...(names.length > 1 ? { roleRound: r.name } : {}),
    }));
  });
  return { rounds: all.slice(0, LOOP_MAX_ROUNDS), extra: Math.max(0, all.length - LOOP_MAX_ROUNDS) };
}

/** A track's standard loop (D-378): unknown types are left out, unknown interviewers become the default. */
export function standardLoopRounds(loop: readonly StandardLoopRound[] | undefined, ctx: LoopPlanContext): PlannedRound[] {
  const types = new Set(availableTypes(ctx).map((c) => c.id));
  const personas = new Set(allowed(ctx).map((p) => p.id));
  const fallback = defaultPersona(ctx);
  return (loop ?? []).map((r) => ({ name: r.name, type: types.has(r.type) ? r.type : null, persona: r.persona && personas.has(r.persona) ? r.persona : fallback }));
}

import { z } from 'zod';
import { EntityIdSchema, LevelIdSchema, TrackSchema } from './content.ts';
import { AiUsedSchema } from './practiceApi.ts';

/**
 * Prep plan files (specs/012-prep-plan/data-model.md, contracts/files.md): `plans/main/intake.yaml`,
 * `plans/main/plan.yaml` and the lines of `plans/main/changes.jsonl`, with snake_case keys.
 */

export const PLAN_FOLDER = 'plans/main';
export const FOUNDATION = 'foundation';

export const PLAN_KINDS = ['mock', 'drill', 'review', 'story', 'research-later'] as const;
export const PlanKindSchema = z.enum(PLAN_KINDS);
export type PlanKind = z.infer<typeof PlanKindSchema>;
export const PLAN_KIND_LABELS: Readonly<Record<PlanKind, string>> = { mock: 'Mock', drill: 'Drill', review: 'Review', story: 'Story', 'research-later': 'Research later' };

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const WeekdaySchema = z.enum(WEEKDAYS);
export type Weekday = z.infer<typeof WeekdaySchema>;
export const WEEKDAY_LABELS: Readonly<Record<Weekday, string>> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

export const PLAN_SOURCES = ['generation', 'revision', 'rules', 'auto-adjust', 're-plan', 'coach'] as const;
export const PlanSourceSchema = z.enum(PLAN_SOURCES);
export type PlanSource = z.infer<typeof PlanSourceSchema>;

export const ITEM_STATES = ['todo', 'done', 'skipped'] as const;
export const ItemStateSchema = z.enum(ITEM_STATES);
export type ItemState = z.infer<typeof ItemStateSchema>;

export const PLAN_LIMITS = {
  weeks: 12,
  minHours: 1,
  maxHours: 40,
  minMinutes: 5,
  maxMinutes: 240,
  itemsPerWeek: 20,
  title: 120,
  reason: 300,
  summary: 300,
  note: 600,
  theme: 120,
  condition: 160,
  notes: 10_000,
  currentRole: 160,
  minFloor: 25,
  maxFloor: 75,
  minMocks: 1,
  maxMocks: 7,
  targets: 40,
} as const;
export const DEFAULT_RULES = { maxMocksPerWeek: 3, foundationFloor: 25 } as const;

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DaySchema = z.string().regex(DAY, 'Use a date like 2026-12-21.');
const IsoSchema = z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T10:00:00.000Z.' });
const words = (max: number) => z.string().trim().min(1, 'Must not be empty.').max(max, `Use at most ${max} characters.`);
const oneLine = (max: number) => words(max).refine((s) => !s.includes('\n'), 'Keep it to one line.');

// ── Dates: plain YYYY-MM-DD days, computed in UTC so no time zone shifts them ──

const DAY_MS = 86_400_000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00.000Z`);
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (day: string, days: number): string => fromMs(toMs(day) + days * DAY_MS);
export const daysBetween = (from: string, to: string): number => Math.round((toMs(to) - toMs(from)) / DAY_MS);
/** `mon` … `sun`. */
export const weekdayOf = (day: string): Weekday => WEEKDAYS[(new Date(toMs(day)).getUTCDay() + 6) % 7]!;
export const mondayOf = (day: string): string => addDays(day, -WEEKDAYS.indexOf(weekdayOf(day)));
/** The plan week a day falls in: 1 for the start week, 0 or less before it. */
export const weekOf = (start: string, day: string): number => Math.floor(daysBetween(start, day) / 7) + 1;
export const weekRange = (start: string, week: number) => ({ start: addDays(start, (week - 1) * 7), end: addDays(start, (week - 1) * 7 + 6) });
/** The day of `weekday` in plan week `week`. */
export const dayInWeek = (start: string, week: number, weekday: Weekday): string => addDays(start, (week - 1) * 7 + WEEKDAYS.indexOf(weekday));

export type Horizon = { weeks: number } | { until: string };
/** Weeks a horizon covers from the plan's start Monday; null outside 1-12. */
export function weeksForHorizon(horizon: Horizon, start: string): number | null {
  const weeks = 'weeks' in horizon ? horizon.weeks : weekOf(start, horizon.until);
  return Number.isInteger(weeks) && weeks >= 1 && weeks <= PLAN_LIMITS.weeks ? weeks : null;
}

// ── intake.yaml ──

const uniqueList = <T extends z.ZodType>(item: T, what: string) =>
  z.array(item).refine((list) => new Set(list).size === list.length, `List each ${what} once.`);

export const WeeklyHoursSchema = z
  .number()
  .min(PLAN_LIMITS.minHours, `Plan at least ${PLAN_LIMITS.minHours} hour a week.`)
  .max(PLAN_LIMITS.maxHours, `Plan at most ${PLAN_LIMITS.maxHours} hours a week.`)
  .refine((h) => Number.isInteger(h * 2), 'Use whole or half hours.');
export const PracticeDaysSchema = uniqueList(WeekdaySchema, 'day').refine((d) => d.length > 0, 'Pick at least one day.');
export const SelfRatingsSchema = z.record(EntityIdSchema, z.number().int().min(1, 'Rate from 1 to 5.').max(5, 'Rate from 1 to 5.'));
export const HorizonWeeksSchema = z.number().int().min(1, 'Plan 1 to 12 weeks.').max(PLAN_LIMITS.weeks, 'Plan 1 to 12 weeks.');

export const IntakeFileSchema = z
  .object({
    tracks: uniqueList(TrackSchema, 'track').refine((t) => t.length > 0, 'Pick at least one direction.'),
    target_levels: z.object({ em: LevelIdSchema.optional(), ic: LevelIdSchema.optional() }).default({}),
    weeks: HorizonWeeksSchema.optional(),
    until: DaySchema.optional(),
    weekly_hours: WeeklyHoursSchema,
    days: PracticeDaysSchema,
    level_today: LevelIdSchema.optional(),
    current_role: oneLine(PLAN_LIMITS.currentRole).optional(),
    roles: uniqueList(EntityIdSchema, 'role').default([]),
    self_ratings: SelfRatingsSchema.default({}),
    notes: words(PLAN_LIMITS.notes).optional(),
    saved: IsoSchema.optional(),
  })
  .superRefine((intake, ctx) => {
    if ((intake.weeks === undefined) === (intake.until === undefined)) {
      ctx.addIssue({ code: 'custom', path: ['weeks'], message: 'Give either a number of weeks or an end date.' });
    }
  });
export type IntakeFile = z.infer<typeof IntakeFileSchema>;

// ── plan.yaml ──

export const RulesFileSchema = z.object({
  practice_days: PracticeDaysSchema,
  max_mocks_per_week: z.number().int().min(PLAN_LIMITS.minMocks, 'Allow 1 to 7 mocks a week.').max(PLAN_LIMITS.maxMocks, 'Allow 1 to 7 mocks a week.').default(DEFAULT_RULES.maxMocksPerWeek),
  foundation_floor: z.number().int().min(PLAN_LIMITS.minFloor, 'Keep the foundation at 25% or more.').max(PLAN_LIMITS.maxFloor, 'Keep the foundation at 75% or less.').default(DEFAULT_RULES.foundationFloor),
});
export type RulesFile = z.infer<typeof RulesFileSchema>;

const LayerIdSchema = z.union([z.literal(FOUNDATION), EntityIdSchema]);
export const PlanItemFileSchema = z.object({
  id: z.string().regex(/^i\d+$/, 'Use an id like i1.'),
  title: oneLine(PLAN_LIMITS.title),
  layer: LayerIdSchema,
  also: z.array(LayerIdSchema).default([]),
  kind: PlanKindSchema,
  minutes: z.number().int().min(PLAN_LIMITS.minMinutes, 'Use 5 to 240 minutes.').max(PLAN_LIMITS.maxMinutes, 'Use 5 to 240 minutes.'),
  day: WeekdaySchema.optional(),
  category: EntityIdSchema.optional(),
  question: EntityIdSchema.optional(),
  /** The story a `story` item rehearses (019, D-310). */
  story: EntityIdSchema.optional(),
  collection: z.string().min(1).optional(),
  round: oneLine(80).optional(),
  condition: oneLine(PLAN_LIMITS.condition).optional(),
  reason: words(PLAN_LIMITS.reason),
  status: z.enum(['done', 'skipped']).optional(),
  /** Set when the roll forward moved this item (014, D-213); it never rolls again. */
  rolled: z.literal(true).optional(),
});
export type PlanItemFile = z.infer<typeof PlanItemFileSchema>;

export const RoundAnchorSchema = z.object({ name: oneLine(80), date: DaySchema });
export type RoundAnchor = z.infer<typeof RoundAnchorSchema>;
export const LayerFileSchema = z.object({ id: LayerIdSchema, summary: words(PLAN_LIMITS.summary), rounds: z.array(RoundAnchorSchema).default([]) });
export type LayerFile = z.infer<typeof LayerFileSchema>;
export const WeekFileSchema = z.object({
  theme: oneLine(PLAN_LIMITS.theme),
  /** Add time (014): minutes on top of the weekly minutes for this week; negative = fewer minutes (015, D-222). */
  extra_minutes: z.number().int().min(-2400, 'Use -2,400 to 1,200 extra minutes.').max(1200, 'Use -2,400 to 1,200 extra minutes.').optional(),
  items: z.array(PlanItemFileSchema).max(PLAN_LIMITS.itemsPerWeek).default([]) });
export type WeekFile = z.infer<typeof WeekFileSchema>;
export const TargetFileSchema = z.object({ layer: LayerIdSchema, round: oneLine(80).optional(), category: EntityIdSchema, target: z.number().min(1).max(5) });
export type TargetFile = z.infer<typeof TargetFileSchema>;

export const PlanFileSchema = z.object({
  start: DaySchema,
  weekly_minutes: z.number().int().min(60).max(PLAN_LIMITS.maxHours * 60),
  rules: RulesFileSchema,
  generated: IsoSchema,
  generated_with: AiUsedSchema,
  note: words(PLAN_LIMITS.note).optional(),
  layers: z.array(LayerFileSchema).min(1, 'List the foundation layer first.'),
  weeks: z.array(WeekFileSchema).min(1, 'List at least one week.').max(PLAN_LIMITS.weeks, 'List at most 12 weeks.'),
  readiness: z.array(TargetFileSchema).max(PLAN_LIMITS.targets).default([]),
});
export type PlanFile = z.infer<typeof PlanFileSchema>;

/** The minutes a plan week offers: the weekly minutes plus any added time (014). `index` is 0-based. */
export const weekCapacity = (plan: Pick<PlanFile, 'weekly_minutes' | 'weeks'>, index: number): number => plan.weekly_minutes + (plan.weeks[index]?.extra_minutes ?? 0);

/** Checks across fields the schema cannot express; the first problem with its dotted field, else null. */
export function planFileProblem(plan: PlanFile): { field: string; message: string } | null {
  if (weekdayOf(plan.start) !== 'mon') return { field: 'start', message: 'Use the Monday the plan starts on.' };
  if (plan.layers[0]?.id !== FOUNDATION) return { field: 'layers.0.id', message: 'List the foundation layer first.' };
  const layers = new Set(plan.layers.map((l) => l.id));
  if (layers.size !== plan.layers.length) return { field: 'layers', message: 'List each layer once.' };
  const short = plan.weeks.findIndex((_, i) => weekCapacity(plan, i) < 0);
  if (short >= 0) return { field: `weeks.${short}.extra_minutes`, message: "A week's time must be 0 or more." };
  const seen = new Set<string>();
  for (const [w, week] of plan.weeks.entries()) {
    for (const [i, item] of week.items.entries()) {
      const at = `weeks.${w}.items.${i}`;
      if (!layers.has(item.layer)) return { field: `${at}.layer`, message: `"${item.layer}" is not a layer of this plan.` };
      if (item.also.some((l) => !layers.has(l))) return { field: `${at}.also`, message: 'Name only layers of this plan.' };
      if (seen.has(item.id)) return { field: `${at}.id`, message: `The id "${item.id}" is used twice.` };
      seen.add(item.id);
    }
  }
  const target = plan.readiness.findIndex((t) => !layers.has(t.layer));
  return target >= 0 ? { field: `readiness.${target}.layer`, message: 'Name a layer of this plan.' } : null;
}

// ── changes.jsonl ──

export const ItemPositionSchema = z.object({ id: z.string(), week: z.number().int().min(1), day: WeekdaySchema.nullable() });
export type ItemPosition = z.infer<typeof ItemPositionSchema>;

/** What a change set, or what it replaced (research R5). */
export const PatchSchema = z.object({
  plan: PlanFileSchema.nullable().optional(),
  generated: IsoSchema.optional(),
  rules: RulesFileSchema.optional(),
  items: z.array(ItemPositionSchema).optional(),
});
export type Patch = z.infer<typeof PatchSchema>;

export const TrimmedSchema = z.object({ week: z.number().int(), title: z.string(), why: z.string() });
export type Trimmed = z.infer<typeof TrimmedSchema>;

export const ChangeLineSchema = z.object({
  id: z.string().regex(/^p\d+$/),
  at: IsoSchema,
  source: PlanSourceSchema,
  summary: z.string().min(1),
  reason: z.string().optional(),
  before: PatchSchema,
  after: PatchSchema,
  trimmed: z.array(TrimmedSchema).optional(),
  round: z.object({ layer: z.string(), name: z.string(), from: DaySchema, to: DaySchema }).optional(),
  /** What the answer check left out (research R3): items of unknown layers or weeks, and unknown references. */
  checks: z.object({ dropped: z.number().int().min(0), cleared: z.number().int().min(0) }).optional(),
  /** A re-plan's changes, one line each (014, D-208). */
  details: z.array(z.string()).max(60).optional(),
});
export type ChangeLine = z.infer<typeof ChangeLineSchema>;
export const UndoLineSchema = z.object({ id: z.string().regex(/^p\d+$/), at: IsoSchema, undo: z.string().regex(/^p\d+$/) });
export type UndoLine = z.infer<typeof UndoLineSchema>;

// ── proposal.yaml (014): a rebuilt plan waiting for Apply ──

export const ProposalFileSchema = z.object({
  option: z.literal('rebuild'),
  basis: z.string().regex(/^[0-9a-f]{16}$/, 'Use the 16-character basis of the plan.'),
  made: IsoSchema,
  ai: AiUsedSchema,
  summary: z.string().max(300).default('Rebuild the remaining weeks.'),
  plan: PlanFileSchema,
  notes: z.record(z.string(), z.string()).default({}),
  warnings: z.array(z.string()).default([]),
});
export type ProposalFile = z.infer<typeof ProposalFileSchema>;

// ── Time as people read it ──

/** "45 min", "1 h", "1 h 30 min". */
export function durationText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
}

/** Hours with at most one decimal: "5 h", "4.5 h". */
export const hoursText = (minutes: number): string => `${Math.round((minutes / 60) * 10) / 10} h`;

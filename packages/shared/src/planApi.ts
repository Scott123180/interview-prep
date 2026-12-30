import { z } from 'zod';
import { CHANGE_DIRECTIONS } from './change.ts';
import { EntityIdSchema, LevelIdSchema, TrackSchema } from './content.ts';
import {
  HorizonWeeksSchema,
  ITEM_STATES,
  ItemStateSchema,
  PLAN_LIMITS,
  PlanKindSchema,
  PlanSourceSchema,
  PracticeDaysSchema,
  SelfRatingsSchema,
  WeekdaySchema,
  WeeklyHoursSchema,
} from './plan.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { FileIssueSchema } from './rolesApi.ts';
import { ScheduleViewSchema } from './schedule.ts';

/** Prep plan API objects (specs/012-prep-plan/data-model.md, contracts/api.md), camelCase. */

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** An optional form value: empty or blank strings mean "not given". */
const blank = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());
const words = (max: number) => z.string().trim().min(1, 'Must not be empty.').max(max, `Use at most ${max} characters.`);

export const IntakeInputSchema = z
  .object({
    tracks: z.array(TrackSchema).min(1, 'Pick at least one direction.').refine((t) => new Set(t).size === t.length, 'List each direction once.'),
    targetLevels: z.object({ em: blank(LevelIdSchema), ic: blank(LevelIdSchema) }).default({}),
    weeks: blank(HorizonWeeksSchema),
    until: blank(z.string().regex(DAY, 'Use a date like 2027-01-31.')),
    weeklyHours: WeeklyHoursSchema,
    days: PracticeDaysSchema,
    levelToday: blank(LevelIdSchema),
    currentRole: blank(words(PLAN_LIMITS.currentRole).refine((s) => !s.includes('\n'), 'Keep it to one line.')),
    roles: z.array(EntityIdSchema).refine((r) => new Set(r).size === r.length, 'List each role once.').default([]),
    selfRatings: SelfRatingsSchema.default({}),
    notes: blank(words(PLAN_LIMITS.notes)),
  })
  .superRefine((input, ctx) => {
    for (const track of input.tracks) {
      if (!input.targetLevels[track]) ctx.addIssue({ code: 'custom', path: ['targetLevels', track], message: 'Pick a target level for this direction.' });
    }
    if ((input.weeks === undefined) === (input.until === undefined)) ctx.addIssue({ code: 'custom', path: ['weeks'], message: 'Give either a number of weeks or an end date.' });
  });
export type IntakeInput = z.infer<typeof IntakeInputSchema>;

export const RulesInputSchema = z.object({
  practiceDays: PracticeDaysSchema,
  maxMocksPerWeek: z.number().int().min(PLAN_LIMITS.minMocks, 'Allow 1 to 7 mocks a week.').max(PLAN_LIMITS.maxMocks, 'Allow 1 to 7 mocks a week.'),
  foundationFloor: z.number().int().min(PLAN_LIMITS.minFloor, 'Keep the foundation at 25% or more.').max(PLAN_LIMITS.maxFloor, 'Keep the foundation at 75% or less.'),
});
export type Rules = z.infer<typeof RulesInputSchema>;

export const ItemStatusInputSchema = z.object({ status: ItemStateSchema });
export type ItemStatusInput = z.infer<typeof ItemStatusInputSchema>;

/** GET /api/plan/intake */
export const IntakeViewSchema = z.object({
  library: z.boolean(),
  file: z.string().nullable(),
  intake: z
    .object({
      tracks: z.array(TrackSchema),
      targetLevels: z.object({ em: z.string().optional(), ic: z.string().optional() }),
      weeks: z.number().optional(),
      until: z.string().optional(),
      weeklyHours: z.number(),
      days: z.array(WeekdaySchema),
      levelToday: z.string().optional(),
      currentRole: z.string().optional(),
      roles: z.array(z.string()),
      selfRatings: z.record(z.string(), z.number()),
      notes: z.string().optional(),
    })
    .nullable(),
  issue: FileIssueSchema.nullable(),
  hasPlan: z.boolean(),
  planner: AiUsedSchema,
});
export type IntakeView = z.infer<typeof IntakeViewSchema>;
export type SavedIntake = NonNullable<IntakeView['intake']>;

export const READINESS_LABELS = ['not-measured', 'needs-work', 'almost', 'on-track'] as const;
export type ReadinessLabel = (typeof READINESS_LABELS)[number];
export const READINESS_LABEL_TEXT: Readonly<Record<ReadinessLabel, string>> = {
  'not-measured': 'Not measured yet',
  'needs-work': 'Needs work',
  almost: 'Almost there',
  'on-track': 'On track',
};

export const LayerViewSchema = z.object({
  id: z.string(),
  kind: z.enum(['foundation', 'role']),
  name: z.string(),
  title: z.string().nullable(),
  summary: z.string(),
  share: z.number().int().min(0),
  next: z.object({ name: z.string(), date: z.string() }).nullable(),
  roleState: z.enum(['active', 'closed', 'archived', 'missing']).nullable(),
});
export type LayerView = z.infer<typeof LayerViewSchema>;

export const ItemViewSchema = z.object({
  id: z.string(),
  title: z.string(),
  layer: z.string(),
  also: z.array(z.string()),
  kind: PlanKindSchema,
  minutes: z.number().int(),
  day: WeekdaySchema.nullable(),
  category: z.string().nullable(),
  categoryName: z.string().nullable(),
  question: z.string().nullable(),
  questionTitle: z.string().nullable(),
  /** The story a `story` item rehearses (019); absent otherwise. */
  story: z.string().optional(),
  collection: z.string().nullable(),
  round: z.string().nullable(),
  condition: z.string().nullable(),
  reason: z.string(),
  status: z.enum(ITEM_STATES),
  doneBy: z.enum(['you', 'session']).nullable(),
  session: z.string().nullable(),
});
export type ItemView = z.infer<typeof ItemViewSchema>;

export const WEEK_FLAGS = ['over-capacity', 'mocks', 'floor'] as const;
export const WeekViewSchema = z.object({
  number: z.number().int().min(1),
  start: z.string(),
  end: z.string(),
  theme: z.string(),
  plannedMinutes: z.number().int(),
  availableMinutes: z.number().int(),
  foundationMinutes: z.number().int(),
  current: z.boolean(),
  flags: z.array(z.object({ kind: z.enum(WEEK_FLAGS), message: z.string() })),
  items: z.array(ItemViewSchema),
});
export type WeekView = z.infer<typeof WeekViewSchema>;

export const ReadinessViewSchema = z.object({
  layer: z.string(),
  layerName: z.string(),
  round: z.string().nullable(),
  category: z.string(),
  categoryName: z.string(),
  target: z.number(),
  mean: z.number().nullable(),
  sessions: z.number().int().min(0),
  label: z.enum(READINESS_LABELS),
  /** Mean of the up to three graded sessions before the latest three (022), null without any. */
  previous: z.number().nullable().optional(),
  /** From `previous` to `mean` (022, `changeOf` at 0.2). */
  trend: z.enum(CHANGE_DIRECTIONS).nullable().optional(),
});
export type ReadinessView = z.infer<typeof ReadinessViewSchema>;

export const ChangeEntrySchema = z.object({
  key: z.string(),
  id: z.string(),
  at: z.string(),
  source: z.union([PlanSourceSchema, z.literal('inbox')]),
  summary: z.string(),
  reason: z.string().nullable(),
  details: z.array(z.string()),
  undoneAt: z.string().nullable(),
});
export type ChangeEntry = z.infer<typeof ChangeEntrySchema>;

export const PlanBodySchema = z.object({
  start: z.string(),
  end: z.string(),
  weeklyMinutes: z.number().int(),
  currentWeek: z.number().int().nullable(),
  ended: z.boolean(),
  generatedAt: z.string(),
  generatedWith: AiUsedSchema,
  note: z.object({ at: z.string(), text: z.string() }).nullable(),
  rules: RulesInputSchema,
  layers: z.array(LayerViewSchema),
  weeks: z.array(WeekViewSchema),
  readiness: z.array(ReadinessViewSchema),
  notInPlan: z.array(z.object({ slug: z.string(), name: z.string() })),
  /** Where the plan stands against today (014). */
  schedule: ScheduleViewSchema,
});
export type PlanBody = z.infer<typeof PlanBodySchema>;

/** GET /api/plan and every plan write. */
export const PlanViewSchema = z.object({
  library: z.boolean(),
  file: z.string().nullable(),
  issue: FileIssueSchema.nullable(),
  today: z.string(),
  planner: AiUsedSchema,
  plan: PlanBodySchema.nullable(),
  changes: z.array(ChangeEntrySchema),
  changeIssues: z.array(FileIssueSchema),
});
export type PlanView = z.infer<typeof PlanViewSchema>;

/** Labels from most to least concerning, for one summary over several rows (013 D-200). */
export const READINESS_CONCERN: readonly ReadinessLabel[] = ['needs-work', 'almost', 'not-measured', 'on-track'];

/** The row with the most concerning label (the first such row), or null without rows. */
export function weakestReadiness<T extends Pick<ReadinessView, 'label'>>(rows: readonly T[]): T | null {
  for (const label of READINESS_CONCERN) {
    const row = rows.find((r) => r.label === label);
    if (row) return row;
  }
  return null;
}

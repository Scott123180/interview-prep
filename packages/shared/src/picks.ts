import { z } from 'zod';
import { ScheduleViewSchema } from './schedule.ts';
import { HiringSignalSchema } from './feedback.ts';
import { ITEM_STATES, PlanKindSchema } from './plan.ts';
import { ReadinessViewSchema } from './planApi.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { DaySchema, IsoSchema } from './roles.ts';

/** The coach's pick and Today (specs/013-today-and-picks/data-model.md, contracts/files.md). */

export const PICK_SOURCES = ['plan', 'round', 'dimension', 'question', 'story'] as const;
export const PickSourceSchema = z.enum(PICK_SOURCES);
export type PickSource = z.infer<typeof PickSourceSchema>;
export const PICK_BASE: Readonly<Record<PickSource, number>> = { plan: 50, round: 40, dimension: 30, question: 20, story: 25 };
export const PICK_PARTS = ['base', 'day', 'round', 'readiness', 'dimension', 'balance', 'variety', 'stale', 'gap'] as const;
export type PickPart = (typeof PICK_PARTS)[number];
export const PICK_LIMITS = { horizonDays: 14, recentDays: 30, recentGraded: 5, weakScore: 2, reasons: 3, reasonLength: 160, shown: 3, failure: 300 } as const;
export const WORDINGS = ['coach', 'template'] as const;
export type Wording = (typeof WORDINGS)[number];

export const PICKS_FILE = 'picks.yaml';

export const ReasonsSchema = z.array(z.string().trim().min(1).max(PICK_LIMITS.reasonLength)).min(1).max(PICK_LIMITS.reasons);
export const PartsSchema = z.partialRecord(z.enum(PICK_PARTS), z.number());
export type Parts = z.infer<typeof PartsSchema>;

export const SavedPickSchema = z.object({ key: z.string().min(1), title: z.string(), score: z.number(), parts: PartsSchema, reasons: ReasonsSchema });
export type SavedPick = z.infer<typeof SavedPickSchema>;

/** `plans/main/picks.yaml`. */
export const PicksFileSchema = z.object({
  day: DaySchema,
  not_today: z.array(z.string()).default([]),
  generated_at: IsoSchema.optional(),
  basis: z.string().regex(/^[0-9a-f]{16}$/, 'Use 16 lowercase hex characters.').optional(),
  wording: z.enum(WORDINGS).optional(),
  ai: AiUsedSchema.optional(),
  failure: z.string().max(PICK_LIMITS.failure).optional(),
  picks: z.array(SavedPickSchema).max(PICK_LIMITS.shown).default([]),
});
export type PicksFile = z.infer<typeof PicksFileSchema>;

export const PickViewSchema = z.object({
  key: z.string(),
  source: PickSourceSchema,
  title: z.string(),
  facts: z.string(),
  forRole: z.object({ slug: z.string(), name: z.string() }).nullable(),
  counts: z.array(z.string()),
  fromPlan: z.boolean(),
  round: z.object({ name: z.string(), date: z.string() }).nullable(),
  reasons: z.array(z.string()),
  practice: z.record(z.string(), z.string()),
  /** Where Start goes when it is not Practice (019, D-311): a story, or a new story for a competency. */
  start: z.string().optional(),
  /** A coding drill's "Solve on your own" (036, FR-045). */
  solo: z.string().optional(),
  score: z.number(),
});
export type PickView = z.infer<typeof PickViewSchema>;

/** GET /api/picks and the picks writes. */
export const PicksViewSchema = z.object({
  library: z.boolean(),
  hasPlan: z.boolean(),
  today: z.string(),
  pick: PickViewSchema.nullable(),
  alternates: z.array(PickViewSchema).max(2),
  wording: z.enum([...WORDINGS, 'pending']),
  failure: z.string().nullable(),
  generatedAt: z.string().nullable(),
  setAside: z.number().int().min(0),
  coach: AiUsedSchema,
});
export type PicksView = z.infer<typeof PicksViewSchema>;

export const NotTodayInputSchema = z.object({ key: z.string().min(1) });
export type NotTodayInput = z.infer<typeof NotTodayInputSchema>;
export const RefreshInputSchema = z.object({ force: z.boolean().optional() });
export type RefreshInput = z.infer<typeof RefreshInputSchema>;

export const TodayItemSchema = z.object({ id: z.string(), title: z.string(), layer: z.string(), layerName: z.string(), kind: PlanKindSchema, minutes: z.number().int(), status: z.enum(ITEM_STATES) });
export type TodayItem = z.infer<typeof TodayItemSchema>;

export const TodayPlanSchema = z.object({
  week: z.number().int().nullable(),
  ended: z.boolean(),
  done: z.number().int().min(0),
  planned: z.number().int().min(0),
  plannedMinutes: z.number().int(),
  availableMinutes: z.number().int(),
  items: z.array(TodayItemSchema),
  /** The plan's schedule state, for the behind banner (014). */
  schedule: ScheduleViewSchema,
});
export type TodayPlan = z.infer<typeof TodayPlanSchema>;

export const UpcomingRoundSchema = z.object({
  slug: z.string(), company: z.string(), title: z.string(), name: z.string(), date: z.string(), days: z.number().int().min(0), readiness: ReadinessViewSchema.nullable(),
});
export type UpcomingRound = z.infer<typeof UpcomingRoundSchema>;

export const LastSessionSchema = z.object({ id: z.string(), startedAt: z.string(), type: z.string(), signal: HiringSignalSchema.nullable(), graded: z.boolean() });
export type LastSession = z.infer<typeof LastSessionSchema>;

/** GET /api/today. */
export const TodayViewSchema = z.object({
  library: z.boolean(),
  today: z.string(),
  roles: z.object({ active: z.number().int().min(0), next: z.object({ slug: z.string(), company: z.string(), name: z.string(), date: z.string() }).nullable() }),
  plan: TodayPlanSchema.nullable(),
  upcoming: z.array(UpcomingRoundSchema),
  lastSession: LastSessionSchema.nullable(),
  inbox: z.object({ new: z.number().int().min(0) }),
  unconfirmed: z.array(z.object({ slug: z.string(), company: z.string() })),
  readiness: z.array(ReadinessViewSchema),
  /** Today's weekly check-in nudge (015, D-232). */
  coach: z.object({ checkInDue: z.boolean() }),
});
export type TodayView = z.infer<typeof TodayViewSchema>;

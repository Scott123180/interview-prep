import { z } from 'zod';
import { READINESS_LABELS } from './planApi.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { ScheduleViewSchema } from './schedule.ts';

/** Re-plan options, previews and the catch-up view (specs/014-replan/data-model.md). */

export const REPLAN_LIMITS = {
  /** At most this % of the weekly minutes missed is "slightly behind" (D-212). */
  slightShare: 25,
  /** Rounds watched for risk and valued +3 (days ahead). */
  watchDays: 14,
  /** Rounds valued +1 (days ahead). */
  nearDays: 28,
  minExtraHours: 0.5,
  maxExtraHours: 20,
  defaultExtraHours: 2,
  defaultExtraWeeks: 2,
  /** Add time grows in steps of this many minutes. */
  extraStep: 30,
} as const;

export const REPLAN_OPTIONS = ['trim', 'add-time', 'narrow', 'pause', 'week-trim', 'week-move', 'rebuild'] as const;
export const ReplanOptionSchema = z.enum(REPLAN_OPTIONS);
export type ReplanOption = z.infer<typeof ReplanOptionSchema>;
export const REPLAN_LABELS: Readonly<Record<ReplanOption, string>> = {
  trim: 'Trim to essentials',
  'add-time': 'Add time',
  narrow: 'Narrow focus',
  pause: 'Pause for a week',
  'week-trim': 'Trim to essentials',
  'week-move': 'Move to later weeks',
  rebuild: 'Rebuild the remaining weeks',
};

export const ReplanInputSchema = z.object({
  option: ReplanOptionSchema,
  week: z.number().int().min(1, 'Pick a week of the plan.').optional(),
  extraHours: z
    .number()
    .min(REPLAN_LIMITS.minExtraHours, 'Add 0.5 to 20 hours a week.')
    .max(REPLAN_LIMITS.maxExtraHours, 'Add 0.5 to 20 hours a week.')
    .refine((h) => Number.isInteger(h * 2), 'Use whole or half hours.')
    .optional(),
  weeks: z.number().int().min(1, 'Add time for at least 1 week.').optional(),
  role: z.string().min(1).optional(),
});
export type ReplanInput = z.infer<typeof ReplanInputSchema>;

export const ReplanApplySchema = ReplanInputSchema.extend({ basis: z.string().regex(/^[0-9a-f]{16}$/, 'Preview the change before applying it.') });
export type ReplanApply = z.infer<typeof ReplanApplySchema>;

export const DIFF_KINDS = ['drop', 'keep', 'move', 'add'] as const;
export const DiffEntrySchema = z.object({
  kind: z.enum(DIFF_KINDS),
  id: z.string(),
  title: z.string(),
  layerName: z.string(),
  fromWeek: z.number().int().nullable(),
  toWeek: z.number().int().nullable(),
  reason: z.string(),
});
export type DiffEntry = z.infer<typeof DiffEntrySchema>;

export const DiffWeekSchema = z.object({ number: z.number().int(), plannedBefore: z.number().int(), plannedAfter: z.number().int(), availableBefore: z.number().int(), availableAfter: z.number().int() });
export type DiffWeek = z.infer<typeof DiffWeekSchema>;

export const DiffTargetSchema = z.object({
  layerName: z.string(),
  round: z.string().nullable(),
  categoryName: z.string(),
  label: z.enum(READINESS_LABELS),
  minutesBefore: z.number().int(),
  minutesAfter: z.number().int(),
});
export type DiffTarget = z.infer<typeof DiffTargetSchema>;

/** What an option (or a coach proposal, 015) would change; nothing is written until Apply. */
export const ReplanPreviewSchema = z.object({
  option: ReplanOptionSchema,
  label: z.string(),
  summary: z.string(),
  basis: z.string(),
  input: ReplanInputSchema,
  changes: z.array(DiffEntrySchema),
  weeks: z.array(DiffWeekSchema),
  readiness: z.array(DiffTargetSchema),
  warnings: z.array(z.string()),
});
export type ReplanPreview = z.infer<typeof ReplanPreviewSchema>;

/** What a coach proposal would change (015): a preview without a re-plan option. */
export const CoachPreviewSchema = ReplanPreviewSchema.omit({ option: true, input: true });
export type CoachPreview = z.infer<typeof CoachPreviewSchema>;
/** The part of a preview PlanDiff shows. */
export type PlanDiffView = Pick<ReplanPreview, 'label' | 'summary' | 'changes' | 'weeks' | 'readiness' | 'warnings'>;

export const OptionViewSchema = z.object({
  id: ReplanOptionSchema,
  label: z.string(),
  summary: z.string(),
  recommended: z.boolean(),
  available: z.boolean(),
  note: z.string().nullable(),
  input: ReplanInputSchema,
  preview: ReplanPreviewSchema.nullable(),
});
export type OptionView = z.infer<typeof OptionViewSchema>;

/** GET /api/plan/catch-up */
export const CatchUpViewSchema = z.object({
  library: z.boolean(),
  hasPlan: z.boolean(),
  today: z.string(),
  schedule: ScheduleViewSchema.nullable(),
  week: z.number().int().nullable(),
  ended: z.boolean(),
  weeksLeft: z.number().int().min(0),
  roles: z.array(z.object({ id: z.string(), name: z.string() })),
  options: z.array(OptionViewSchema),
  rebuild: z.object({ planner: AiUsedSchema, proposal: ReplanPreviewSchema.nullable() }),
});
export type CatchUpView = z.infer<typeof CatchUpViewSchema>;

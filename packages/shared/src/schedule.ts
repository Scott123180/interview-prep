import { z } from 'zod';

/**
 * Where the plan stands against today (014, research R1-R2, D-212). Kept apart from `replan.ts` so
 * the plan view (`planApi.ts`) can include it without an import cycle.
 */

export const SCHEDULE_STATES = ['on-track', 'slightly-behind', 'behind', 'at-risk'] as const;
export const ScheduleStateSchema = z.enum(SCHEDULE_STATES);
export type ScheduleState = z.infer<typeof ScheduleStateSchema>;
export const SCHEDULE_LABELS: Readonly<Record<ScheduleState, string>> = { 'on-track': 'On track', 'slightly-behind': 'Slightly behind', behind: 'Behind', 'at-risk': 'At risk' };

export const WatchedRoundSchema = z.object({
  layer: z.string(),
  layerName: z.string(),
  name: z.string(),
  date: z.string(),
  days: z.number().int().min(0),
  openItems: z.number().int().min(0),
  openMinutes: z.number().int().min(0),
  minutesLeft: z.number().int().min(0),
  missedItems: z.number().int().min(0),
  atRisk: z.boolean(),
});
export type WatchedRound = z.infer<typeof WatchedRoundSchema>;

export const ScheduleViewSchema = z.object({
  state: ScheduleStateSchema,
  label: z.string(),
  /** The one-line fact for Today's banner; null when on track. */
  headline: z.string().nullable(),
  reasons: z.array(z.string()),
  missed: z.object({ items: z.number().int().min(0), minutes: z.number().int().min(0), weeks: z.number().int().min(0) }),
  rounds: z.array(WatchedRoundSchema),
});
export type ScheduleView = z.infer<typeof ScheduleViewSchema>;

/** The state of a plan with nothing missed and no round at risk. */
export const ON_TRACK_SCHEDULE: ScheduleView = { state: 'on-track', label: SCHEDULE_LABELS['on-track'], headline: null, reasons: [], missed: { items: 0, minutes: 0, weeks: 0 }, rounds: [] };

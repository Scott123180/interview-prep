import { z } from 'zod';
import { CHANGE_DIRECTIONS } from './change.ts';
import { ReadinessViewSchema } from './planApi.ts';

/** History's Trends tab (specs/022-trends/contracts/api.md, data-model.md). */

/** The window: the last 30 days, and the 30 days before for changes (the coach's pick window, 013). */
export const TREND_WINDOW_DAYS = 30;
/** The answer-length target shown under the average (wireframe). */
export const ANSWER_TARGET_TEXT = 'target 2–3 min';
/** How many weakest rubric items the card lists. */
export const WEAKEST_ITEMS = 3;

const Change = z.enum(CHANGE_DIRECTIONS).nullable();
const Score = z.number().min(0).max(5);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const TypeTrendSchema = z.object({
  type: z.string(),
  name: z.string(),
  mean: Score,
  sessions: z.number().int().min(1),
  readiness: ReadinessViewSchema.nullable(),
});
export type TypeTrend = z.infer<typeof TypeTrendSchema>;

export const ItemTrendSchema = z.object({ id: z.string(), name: z.string(), mean: Score, previous: Score.nullable(), change: Change });
export type ItemTrend = z.infer<typeof ItemTrendSchema>;

export const DeliveryTrendSchema = z.object({
  answers: z.number().int().min(1),
  averageSeconds: z.number().int().min(0),
  fillersPerMinute: z.number().min(0).nullable(),
  previousFillersPerMinute: z.number().min(0).nullable(),
  fillersChange: Change,
  wpm: z.number().int().min(0).nullable(),
  previousWpm: z.number().int().min(0).nullable(),
  paceChange: Change,
});
export type DeliveryTrend = z.infer<typeof DeliveryTrendSchema>;

/** Time to start answering over the window's timed answers (026), seconds to one decimal. */
export const StartTrendSchema = z.object({
  answers: z.number().int().min(1),
  averageSeconds: z.number().min(0),
  previousAverageSeconds: z.number().min(0).nullable(),
  change: Change,
});
export type StartTrend = z.infer<typeof StartTrendSchema>;

/** Solo coding over the window (036, FR-043): apart from the rubric averages. */
export const SoloTrendSchema = z.object({
  attempts: z.number().int().min(1),
  /** Distinct problems solved. */
  solved: z.number().int().min(0),
  byPattern: z.array(z.object({ id: z.string(), name: z.string(), solved: z.number().int().min(1) })),
  /** Share of attempts with a Submit whose first Submit passed, 0-1. */
  firstSubmitRate: z.number().min(0).max(1).nullable(),
  medianSolveMs: z.number().int().min(0).nullable(),
  hintsPerSolve: z.number().min(0).nullable(),
});
export type SoloTrend = z.infer<typeof SoloTrendSchema>;

export const TrendsViewSchema = z.object({
  library: z.boolean(),
  today: Day,
  from: Day,
  types: z.array(TypeTrendSchema),
  weakest: z.array(ItemTrendSchema).max(WEAKEST_ITEMS),
  delivery: DeliveryTrendSchema.nullable(),
  start: StartTrendSchema.nullable(),
  solo: SoloTrendSchema.nullable().default(null),
});
export type TrendsView = z.infer<typeof TrendsViewSchema>;

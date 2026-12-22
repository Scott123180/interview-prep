import { FOUNDATION, type LayerFile, PLAN_LIMITS, type PlanItemFile, PlanKindSchema, type TargetFile, type WeekFile, WeekdaySchema } from '@interview-prep/shared';
import { z } from 'zod';

/**
 * The planner's structured answer (research R2) and the reference checks that turn it into plan
 * weeks (research R3). Optional values are `null`, never missing, so the JSON schema is strict.
 */

const text = (max: number) => z.string().trim().min(1).max(max);
const nullableText = (max: number) => z.string().trim().max(max).nullable();

const AnswerItemSchema = z.object({
  title: text(PLAN_LIMITS.title),
  layer: z.string().min(1),
  also: z.array(z.string()),
  kind: PlanKindSchema,
  minutes: z.number().int().min(PLAN_LIMITS.minMinutes).max(PLAN_LIMITS.maxMinutes),
  day: WeekdaySchema.nullable(),
  category: z.string().nullable(),
  question: z.string().nullable(),
  collection: z.string().nullable(),
  round: nullableText(80),
  condition: nullableText(PLAN_LIMITS.condition),
  reason: text(PLAN_LIMITS.reason),
});

export const PlannerAnswerSchema = z.object({
  note: text(PLAN_LIMITS.note),
  foundation: text(PLAN_LIMITS.summary),
  overlays: z.array(z.object({ role: z.string(), summary: text(PLAN_LIMITS.summary) })),
  weeks: z.array(z.object({ week: z.number().int(), theme: text(PLAN_LIMITS.theme), items: z.array(AnswerItemSchema).max(PLAN_LIMITS.itemsPerWeek) })).max(PLAN_LIMITS.weeks),
  readiness: z.array(z.object({ layer: z.string(), round: z.string().nullable(), category: z.string(), target: z.number().min(1).max(5) })).max(PLAN_LIMITS.targets),
});
export type PlannerAnswer = z.infer<typeof PlannerAnswerSchema>;
type AnswerItem = z.infer<typeof AnswerItemSchema>;

/** What the answer may refer to. */
export interface AnswerContext {
  weeks: number;
  /** Included roles: company and round names. */
  roles: ReadonlyMap<string, { company: string; rounds: readonly string[] }>;
  categories: ReadonlySet<string>;
  /** Question id → its category. */
  questions: ReadonlyMap<string, string>;
  collections: ReadonlySet<string>;
}

export interface CheckedAnswer {
  note: string;
  layers: LayerFile[];
  weeks: WeekFile[];
  readiness: TargetFile[];
  /** Items dropped: unknown layer or a week outside the plan. */
  dropped: number;
  /** References cleared: unknown category, question, collection or round. */
  cleared: number;
}

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const defined = <T extends object>(record: T): T => Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined && v !== null)) as T;

function toItem(raw: AnswerItem, id: string, ctx: AnswerContext, count: () => void): PlanItemFile {
  const keep = (value: string | null, ok: boolean) => {
    if (value === null || value === '') return undefined;
    if (!ok) count();
    return ok ? value : undefined;
  };
  const questionCategory = raw.question === null ? undefined : ctx.questions.get(raw.question);
  const question = keep(raw.question, questionCategory !== undefined);
  const category = questionCategory ?? keep(raw.category, raw.category !== null && ctx.categories.has(raw.category));
  const rounds = ctx.roles.get(raw.layer)?.rounds ?? [];
  const also = [...new Set(raw.also)].filter((l) => l !== raw.layer && (l === FOUNDATION || ctx.roles.has(l)));
  return defined({
    id, title: oneLine(raw.title), layer: raw.layer, also, kind: raw.kind, minutes: raw.minutes, day: raw.day ?? undefined, category, question,
    collection: keep(raw.collection, raw.collection !== null && ctx.collections.has(raw.collection)),
    round: keep(raw.round, raw.round !== null && rounds.includes(raw.round)),
    condition: raw.condition ? oneLine(raw.condition) : undefined, reason: raw.reason,
  }) as PlanItemFile;
}

function checkTargets(answer: PlannerAnswer, ctx: AnswerContext): TargetFile[] {
  const seen = new Set<string>();
  return answer.readiness.flatMap((t) => {
    if ((t.layer !== FOUNDATION && !ctx.roles.has(t.layer)) || !ctx.categories.has(t.category)) return [];
    const round = t.round !== null && (ctx.roles.get(t.layer)?.rounds ?? []).includes(t.round) ? t.round : undefined;
    const key = `${t.layer}|${round ?? ''}|${t.category}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [defined({ layer: t.layer, round, category: t.category, target: Math.round(t.target * 10) / 10 }) as TargetFile];
  });
}

/** The answer as plan weeks, layers and targets, with what was dropped or cleared counted (research R3). */
export function checkAnswer(answer: PlannerAnswer, ctx: AnswerContext): CheckedAnswer {
  let dropped = 0;
  let cleared = 0;
  let next = 0;
  const weeks: WeekFile[] = Array.from({ length: ctx.weeks }, (_, i) => ({ theme: `Week ${i + 1}`, items: [] }));
  const themed = new Set<number>();
  for (const raw of answer.weeks) {
    const week = weeks[raw.week - 1];
    if (!week) { dropped += raw.items.length; continue; }
    if (!themed.has(raw.week)) week.theme = oneLine(raw.theme);
    themed.add(raw.week);
    for (const item of raw.items) {
      if (item.layer !== FOUNDATION && !ctx.roles.has(item.layer)) { dropped += 1; continue; }
      next += 1;
      week.items.push(toItem(item, `i${next}`, ctx, () => (cleared += 1)));
    }
  }
  const summaries = new Map(answer.overlays.map((o) => [o.role, o.summary]));
  const layers: LayerFile[] = [
    { id: FOUNDATION, summary: answer.foundation, rounds: [] },
    ...[...ctx.roles].map(([slug, role]) => ({ id: slug, summary: summaries.get(slug) ?? `Prep for ${role.company}.`, rounds: [] })),
  ];
  return { note: answer.note, layers, weeks, readiness: checkTargets(answer, ctx), dropped, cleared };
}

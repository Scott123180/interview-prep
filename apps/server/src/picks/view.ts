import { CODING_TYPE, durationText, FOUNDATION, PICK_LIMITS, type PicksFile, type PicksView, type PickView, PLAN_KIND_LABELS } from '@interview-prep/shared';
import type { PickContext } from './context.ts';
import type { Ranked } from './score.ts';

/** What the screens show from the ranking and the saved file (research R3, R5). */

export interface Shown {
  list: Ranked[];
  wording: PicksView['wording'];
  failure: string | null;
  generatedAt: string | null;
  setAside: number;
}

/** The saved file still words today's ranking. */
export const isFresh = (file: PicksFile | null, basis: string, today: string): file is PicksFile & { wording: NonNullable<PicksFile['wording']> } =>
  file !== null && file.day === today && file.basis === basis && file.wording !== undefined && file.picks.length > 0;

/** The saved order and reasons first (when fresh), then the rest of the ranking; set-aside keys left out; three shown. */
export function shownPicks(ranked: readonly Ranked[], file: PicksFile | null, basis: string, today: string): Shown {
  const aside = new Set(file?.day === today ? file.not_today : []);
  const fresh = isFresh(file, basis, today);
  const saved = fresh ? file.picks.flatMap((p) => { const r = ranked.find((x) => x.key === p.key); return r ? [{ ...r, reasons: p.reasons }] : []; }) : [];
  const order = [...saved, ...ranked.filter((r) => !saved.some((s) => s.key === r.key))];
  const list = order.filter((r) => !aside.has(r.key)).slice(0, PICK_LIMITS.shown);
  const wording = fresh ? file.wording : ranked.length === 0 ? 'template' : 'pending';
  return { list, wording, failure: fresh ? (file.failure ?? null) : null, generatedAt: fresh ? (file.generated_at ?? null) : null, setAside: aside.size };
}

function layerName(ctx: PickContext, id: string): string {
  return ctx.plan.layers.find((l) => l.id === id)?.name ?? ctx.roles.find((r) => r.slug === id)?.company ?? id;
}

/** A coding drill can be done alone (036, FR-045): the problem itself, or Solve problems. */
function soloPath(r: Ranked): string | undefined {
  if (r.kind !== 'drill' || r.type !== CODING_TYPE) return undefined;
  return r.practice.question ? `/solo/${encodeURIComponent(r.practice.question)}` : '/practice?tab=solve';
}

/** One card (data-model.md PickView). */
export function pickView(r: Ranked, ctx: PickContext): PickView {
  return {
    key: r.key, source: r.source, title: r.title,
    facts: [PLAN_KIND_LABELS[r.kind], r.minutes ? durationText(r.minutes) : null].filter(Boolean).join(' · '),
    forRole: r.layer === FOUNDATION ? null : { slug: r.layer, name: layerName(ctx, r.layer) },
    counts: r.also.filter((l) => l !== r.layer).map((l) => layerName(ctx, l)),
    fromPlan: r.source === 'plan', round: r.round, reasons: r.reasons, practice: r.practice, ...(r.start ? { start: r.start } : {}), score: r.score,
    ...(soloPath(r) ? { solo: soloPath(r) } : {}),
  };
}

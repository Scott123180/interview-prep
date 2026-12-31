import { type PlanBody, type PlanSpan, weekOf as planWeekOf } from '@interview-prep/shared';

/** What History needs from the current plan (030, research R2): its span, each day's week, and the items a session marked done. */
export interface PlanContext {
  span: PlanSpan | null;
  /** The plan week holding a local `YYYY-MM-DD` day; null outside the plan or without one. */
  weekOf: (day: string) => number | null;
  /** Items the plan marks done by this session (`doneBy: 'session'`). */
  itemsOf: (session: string) => { id: string; title: string }[];
}

export const NO_PLAN: PlanContext = { span: null, weekOf: () => null, itemsOf: () => [] };

/** The plan context of the plan view's body; NO_PLAN without a plan. */
export function planContextOf(body: PlanBody | null): PlanContext {
  if (!body || body.weeks.length === 0) return NO_PLAN;
  const span = { start: body.start, weeks: body.weeks.length };
  const items = new Map<string, { id: string; title: string }[]>();
  for (const item of body.weeks.flatMap((w) => w.items)) {
    if (item.doneBy !== 'session' || item.session === null) continue;
    items.set(item.session, [...(items.get(item.session) ?? []), { id: item.id, title: item.title }]);
  }
  return {
    span,
    weekOf: (day) => {
      const week = planWeekOf(span.start, day);
      return week >= 1 && week <= span.weeks ? week : null;
    },
    itemsOf: (session) => items.get(session) ?? [],
  };
}

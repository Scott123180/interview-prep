import { addDays, COACH_LIMITS, daysBetween, localDay, type HistoryEntry, type ItemView, PICK_LIMITS, type PlanBody, type RoleSummary, type TodayPlan, type TodayView, type UpcomingRound, upcomingRounds, weakestReadiness, weekdayOf } from '@interview-prep/shared';
import { isActiveRole, type RoleRounds } from '../picks/index.ts';

/** Everything Today shows (contracts/ui.md), derived from the plan view, roles, history and inbox. */
export interface TodayInput {
  library: boolean;
  today: string;
  plan: PlanBody | null;
  /** Every role (archived and closed included). */
  roles: readonly RoleSummary[];
  /** Active roles with their rounds. */
  rounds: readonly RoleRounds[];
  /** History, newest first. */
  sessions: readonly HistoryEntry[];
  inboxNew: number;
  /** When the newest coach check-in started (015); null for none, undefined without a coach. */
  lastCheckIn?: string | null;
}

const countsWeek = (i: ItemView) => i.status !== 'skipped';

function planOf(plan: PlanBody, today: string): TodayPlan {
  const week = plan.weeks.find((w) => w.current);
  const items = week?.items.filter(countsWeek) ?? [];
  const names = new Map(plan.layers.map((l) => [l.id, l.name]));
  return {
    week: week?.number ?? null, ended: plan.ended,
    done: items.filter((i) => i.status === 'done').length, planned: items.length,
    plannedMinutes: week?.plannedMinutes ?? 0, availableMinutes: week?.availableMinutes ?? plan.weeklyMinutes, schedule: plan.schedule,
    items: (week?.items ?? []).filter((i) => i.day === weekdayOf(today)).map((i) => ({ id: i.id, title: i.title, layer: i.layer, layerName: names.get(i.layer) ?? i.layer, kind: i.kind, minutes: i.minutes, status: i.status })),
  };
}

/** Dated, not done rounds of active roles from today to 14 days ahead, by date, with their weakest readiness (D-200). */
export function upcomingOf(rounds: readonly RoleRounds[], plan: PlanBody | null, today: string): UpcomingRound[] {
  const last = addDays(today, PICK_LIMITS.horizonDays);
  return rounds
    .flatMap((role) => upcomingRounds(role.rounds, today).filter((r) => r.date !== null && r.date <= last).map((r) => {
      const rows = plan?.readiness.filter((x) => x.layer === role.slug) ?? [];
      const ofRound = rows.filter((x) => x.round === r.name);
      const readiness = weakestReadiness(ofRound.length > 0 ? ofRound : rows.filter((x) => x.round === null));
      return { slug: role.slug, company: role.company, title: role.title, name: r.name, date: r.date!, days: daysBetween(today, r.date!), readiness };
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.company.localeCompare(b.company));
}

function nextOf(active: readonly RoleSummary[], today: string): TodayView['roles']['next'] {
  const next = active.filter((r) => r.next && r.next.date >= today).sort((a, b) => a.next!.date.localeCompare(b.next!.date))[0];
  return next ? { slug: next.slug, company: next.company, name: next.next!.label, date: next.next!.date } : null;
}

function lastOf(sessions: readonly HistoryEntry[]): TodayView['lastSession'] {
  // A solo coding attempt (036) has no report to open or get, so the card skips it.
  const last = sessions.find((s) => s.status !== 'active' && !s.solo);
  return last ? { id: last.id, startedAt: last.startedAt, type: last.type.name, signal: last.report.signal, graded: last.report.state === 'ready' } : null;
}

/** A plan that runs this week and no check-in in the last 7 days (D-232). */
function checkInDue({ library, plan, today, lastCheckIn }: TodayInput): boolean {
  if (!library || !plan || plan.ended || plan.currentWeek === null || lastCheckIn === undefined) return false;
  return lastCheckIn === null || daysBetween(localDay(new Date(lastCheckIn)), today) >= COACH_LIMITS.checkInDays;
}

export function todayView(input: TodayInput): TodayView {
  const active = input.roles.filter(isActiveRole);
  return {
    library: input.library, today: input.today,
    roles: { active: active.length, next: nextOf(active, input.today) },
    plan: input.plan ? planOf(input.plan, input.today) : null,
    upcoming: upcomingOf(input.rounds, input.plan, input.today),
    lastSession: lastOf(input.sessions),
    inbox: { new: input.inboxNew },
    unconfirmed: active.filter((r) => r.level?.status !== 'confirmed').map((r) => ({ slug: r.slug, company: r.company })),
    readiness: input.plan?.readiness ?? [],
    coach: { checkInDue: checkInDue(input) },
  };
}

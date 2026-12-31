import type { PlanSpan } from '@interview-prep/shared';

/** Calendar weeks for History (D-105): weeks start on Monday, local time; plan weeks inside the plan (030, research R3). */

export interface WeekGroup<T> {
  start: Date;
  label: string;
  sessions: T[];
}

const DAY_MS = 86_400_000;

/** Monday 00:00 local time of the week holding `date`. */
export function weekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

/** "This week", "Last week", or "Week of Nov 30" (", 2025" when not the current year). */
export function weekLabel(start: Date, now: Date): string {
  const current = weekStart(now);
  if (start.getTime() === current.getTime()) return 'This week';
  if (Math.round((current.getTime() - start.getTime()) / DAY_MS) === 7) return 'Last week';
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', ...(start.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) };
  return `Week of ${start.toLocaleDateString('en-US', options)}`;
}

/** 00:00 local time on the first day of plan week `week`. */
export function planWeekStart(plan: PlanSpan, week: number): Date {
  const [y, m, d] = plan.start.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d + (week - 1) * 7);
}

/** The week a record belongs to: its plan week when it has one, else its calendar week. */
function weekOf(record: { startedAt: string; planWeek?: number | null }, now: Date, plan: PlanSpan | null): { key: string; start: Date; label: string } {
  if (plan && record.planWeek) {
    const start = planWeekStart(plan, record.planWeek);
    return { key: `plan-${record.planWeek}`, start, label: `${weekLabel(start, now)} · plan week ${record.planWeek}` };
  }
  const start = weekStart(new Date(record.startedAt));
  return { key: `week-${start.getTime()}`, start, label: weekLabel(start, now) };
}

/** Consecutive records of the same week, in the order given (newest first). */
export function groupByWeek<T extends { startedAt: string; planWeek?: number | null }>(records: readonly T[], now: Date, plan: PlanSpan | null = null): WeekGroup<T>[] {
  const groups: (WeekGroup<T> & { key: string })[] = [];
  for (const record of records) {
    const week = weekOf(record, now, plan);
    const last = groups.at(-1);
    if (last && last.key === week.key) last.sessions.push(record);
    else groups.push({ ...week, sessions: [record] });
  }
  return groups.map(({ key: _key, ...group }) => group);
}

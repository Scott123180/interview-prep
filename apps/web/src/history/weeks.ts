/** Calendar weeks for History (D-105): weeks start on Monday, local time. */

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

/** Consecutive sessions of the same week, in the order given (newest first from the server). */
export function groupByWeek<T extends { startedAt: string }>(sessions: readonly T[], now: Date): WeekGroup<T>[] {
  const groups: WeekGroup<T>[] = [];
  for (const session of sessions) {
    const start = weekStart(new Date(session.startedAt));
    const last = groups.at(-1);
    if (last && last.start.getTime() === start.getTime()) last.sessions.push(session);
    else groups.push({ start, label: weekLabel(start, now), sessions: [session] });
  }
  return groups;
}

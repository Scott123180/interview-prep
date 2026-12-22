import { HIRING_SIGNAL_LABELS, type LastSession, type TodayView } from '@interview-prep/shared';

/** Today's wording (specs/013-today-and-picks/contracts/ui.md). */

const parts = (day: string) => day.split('-').map(Number) as [number, number, number];
const dateOf = (day: string) => new Date(parts(day)[0], parts(day)[1] - 1, parts(day)[2]);

/** "Good morning" before 12, "Good afternoon" before 18, else "Good evening". */
export const greeting = (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');

/** `2026-12-22` → "Tuesday, Dec 22". */
export const longDate = (day: string) => dateOf(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

/** `2026-12-23` → "Dec 23". */
export const shortDay = (day: string) => dateOf(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** "3 active roles · next: Kestrel Health · Recruiter screen, Dec 23". */
export function rolesLine(roles: TodayView['roles']): string {
  if (roles.active === 0) return 'No active roles yet.';
  const count = `${roles.active} active role${roles.active === 1 ? '' : 's'}`;
  return roles.next ? `${count} · next: ${roles.next.company} · ${roles.next.name}, ${shortDay(roles.next.date)}` : count;
}

/** "Behavioral · Dec 18 · Lean hire" or "… · Not graded yet". */
export function lastLine(last: LastSession): string {
  const day = new Date(last.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${last.type} · ${day} · ${last.graded && last.signal ? HIRING_SIGNAL_LABELS[last.signal] : 'Not graded yet'}`;
}

export const inboxLine = (count: number) => (count === 0 ? 'Nothing new in your inbox.' : `${count} new in your inbox`);

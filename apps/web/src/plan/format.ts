import { type AiUsedInfo, type ChangeEntry, durationText, hoursText, PROVIDER_LABELS, type PlanKind, PLAN_KIND_LABELS, WEEKDAY_LABELS, type Weekday } from '@interview-prep/shared';

/** Plan screen wording (specs/012-prep-plan/contracts/ui.md). */

const parts = (day: string) => day.split('-').map(Number) as [number, number, number];
const month = (day: string) => new Date(parts(day)[0], parts(day)[1] - 1, 1).toLocaleDateString('en-US', { month: 'short' });

/** `2027-01-14` → "Jan 14" (", 2028" when not `currentYear`). */
export function shortDate(day: string, currentYear = new Date().getFullYear()): string {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(y === currentYear ? {} : { year: 'numeric' }) });
}

/** The local day of a timestamp: "Dec 19". */
export function dayOf(at: string, currentYear = new Date().getFullYear()): string {
  const d = new Date(at);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() === currentYear ? {} : { year: 'numeric' }) });
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** "Dec 21–27", or "Dec 28–Jan 3" across months. */
export function weekDates({ start, end }: { start: string; end: string }): string {
  const [, sm] = parts(start);
  const [, em, ed] = parts(end);
  return `${month(start)} ${parts(start)[2]}–${sm === em ? '' : `${month(end)} `}${ed}`;
}

/** "Foundation + 2 role overlays · 5 h a week". */
export function planSubtitle(layers: number, weeklyMinutes: number): string {
  const overlays = layers - 1;
  return `${overlays === 0 ? 'Foundation only' : `Foundation + ${plural(overlays, 'role overlay')}`} · ${hoursText(weeklyMinutes)} a week`;
}

export const capacityText = (planned: number, available: number) => `${hoursText(planned)} planned / ${hoursText(available)} available`;

/** "Mock · 45 min · Sat". */
export function itemFacts(item: { kind: PlanKind; minutes: number; day: Weekday | null }): string {
  return [PLAN_KIND_LABELS[item.kind], durationText(item.minutes), item.day ? WEEKDAY_LABELS[item.day] : null].filter(Boolean).join(' · ');
}

export const layerNext = (next: { name: string; date: string } | null, currentYear?: number) => (next ? `${next.name} · ${shortDate(next.date, currentYear)}` : 'No date yet');

const SOURCES: Record<ChangeEntry['source'], string> = { generation: 'Built', revision: 'Revised', rules: 'Rules', 'auto-adjust': 'Auto-adjust', 're-plan': 'Re-plan', coach: 'Coach', inbox: 'Inbox' };
export const sourceLabel = (source: ChangeEntry['source']) => SOURCES[source];

/** "Claude · claude-opus-5-5 · high" for the AI job a screen names. */
export const aiText = (ai: AiUsedInfo) => `${ai.provider === 'fake' ? 'Fake provider' : PROVIDER_LABELS[ai.provider]} · ${ai.model} · ${ai.effort}`;

/** "4.5 h of 5 h". */
export const hoursOf = (planned: number, available: number) => `${hoursText(planned)} of ${hoursText(available)}`;

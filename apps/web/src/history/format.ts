import { HIRING_SIGNAL_LABELS, type HistoryEntry, type ReportSummary } from '@interview-prep/shared';

/** "Wed, Dec 9" in local time. */
export const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** "Dec 9" in local time. */
export const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Whole minutes, at least 1 (FR-005). */
export const durationLabel = (ms: number) => `${Math.max(1, Math.round(ms / 60_000))} min`;

/** The hiring signal, or why there is none. */
export function reportLabel(report: ReportSummary): string {
  if (report.state === 'ready' && report.signal) return HIRING_SIGNAL_LABELS[report.signal];
  return report.state === 'invalid' ? 'Report unreadable' : 'Not graded';
}

const UNFINISHED: Record<string, string> = { active: 'In progress', interrupted: 'Interrupted' };

/** The duration of an ended session, else its status. */
export function statusLabel(entry: Pick<HistoryEntry, 'status' | 'durationMs'>): string {
  return entry.durationMs === null ? (UNFINISHED[entry.status] ?? 'Ended') : durationLabel(entry.durationMs);
}

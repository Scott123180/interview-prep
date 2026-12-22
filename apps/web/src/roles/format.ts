import { FINDING_LABELS, type RoleSummary, type ScaleTrack, STAGE_LABELS, type TimelineEvent } from '@interview-prep/shared';

/** "M2 → Senior EM ✓", "EM II → Senior EM · unconfirmed", "L6" or "" (contracts/ui.md, card). */
export function levelLine({ levelName, level }: Pick<RoleSummary, 'levelName' | 'level'>): string {
  if (!level) return levelName ?? '';
  const prefix = levelName ? `${levelName} → ` : '';
  if (level.name === null) return `${prefix}"${level.id}" (not on the scale)`;
  return `${prefix}${level.name}${level.status === 'confirmed' ? ' ✓' : ' · unconfirmed'}`;
}

/** `2026-12-23` → "Dec 23" (", 2027" when not `currentYear`). */
export function shortDate(day: string, currentYear = new Date().getFullYear()): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', ...(y === currentYear ? {} : { year: 'numeric' }) };
  return new Date(y, m - 1, d).toLocaleDateString('en-US', options);
}

export const nextLine = (next: { date: string; label: string }, currentYear?: number) => `${next.label} ${shortDate(next.date, currentYear)}`;

/** The local day of a timestamp, like "Dec 3" (year when not this year). */
export function eventDay(at: string, currentYear = new Date().getFullYear()): string {
  const d = new Date(at);
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', ...(d.getFullYear() === currentYear ? {} : { year: 'numeric' }) };
  return d.toLocaleDateString('en-US', options);
}

/** Level id → its name on the track, or the id when the scale lacks it. */
export const levelNameIn = (track: ScaleTrack) => (id: string) => track.levels.find((l) => l.id === id)?.name ?? id;

const FIELD_WORDS: Record<string, string> = { levelName: 'level name', jobDescription: 'job description', applied: 'applied date', next: 'next date' };

/** A readable sentence per timeline event (data-model.md TimelineEvent), naming the inbox item it came from (010). */
export function eventSentence(event: TimelineEvent, levelName: (id: string) => string): string {
  const sentence = sentenceOf(event, levelName);
  return event.via ? `${sentence} · from the inbox: ${event.via}` : sentence;
}

function sentenceOf(event: TimelineEvent, levelName: (id: string) => string): string {
  switch (event.kind) {
    case 'created':
      return `Role added in ${STAGE_LABELS[event.stage]}`;
    case 'stage':
      return `Moved from ${STAGE_LABELS[event.from]} to ${STAGE_LABELS[event.to]}`;
    case 'note':
      return event.text;
    case 'level-suggested':
      return `Level suggested: ${levelName(event.level)} (${event.confidence} confidence)`;
    case 'level-confirmed':
      return `Level confirmed: ${levelName(event.level)}${event.by === 'you' ? ' (your choice)' : ''}`;
    case 'edited':
      return `Details edited: ${event.fields.map((f) => FIELD_WORDS[f] ?? f).join(', ')}`;
    case 'archived':
      return 'Archived';
    case 'restored':
      return 'Restored';
    case 'applied':
    case 'undone':
      return event.text;
    case 'researched':
      return `Researched the company (${event.sources} ${event.sources === 1 ? 'source' : 'sources'})`;
    case 'research':
      return researchSentence(event);
    case 'practiced':
      return event.round ? `Practiced ${event.round} (${event.mock} mock)` : `Practiced a ${event.mock} mock`;
  }
}

type ResearchEvent = Extract<TimelineEvent, { kind: 'research' }>;

/** A research suggestion accepted, dismissed, restored or removed (018, contracts/ui.md). */
function researchSentence(event: ResearchEvent): string {
  const label = FINDING_LABELS[event.finding];
  if (event.action === 'dismissed') return `Research: dismissed the ${label} — ${event.text}`;
  if (event.action === 'restored') return `Research: brought back the ${label}`;
  if (event.action === 'removed') return 'Research: removed company values from grading';
  if (event.finding === 'values') return `Research: added company values to grading — ${event.text}`;
  if (event.finding === 'persona') return `Research: added the persona ${event.text}`;
  return `Research: added ${event.text}`;
}

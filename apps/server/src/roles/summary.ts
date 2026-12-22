import type { Role, RoleSummary, Scale, ScaleTrack, Track } from '@interview-prep/shared';

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day (`YYYY-MM-DD`) of a time; server and browser share the machine's zone. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The date set by hand, else the earliest round not done on or after `today` (plan "Next date"). */
export function nextDate(role: Role, today: string): Role['next'] {
  if (role.next) return role.next;
  const upcoming = role.rounds
    .filter((r): r is typeof r & { date: string } => !r.done && r.date !== null && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return upcoming ? { date: upcoming.date, label: upcoming.name } : null;
}

export function trackOf(scale: Scale, track: Track): ScaleTrack {
  const { name, levels } = scale.tracks[track];
  return { id: track, name, levels: levels.map(({ id, name: levelName, summary }) => ({ id, name: levelName, summary })) };
}

/** What a board card needs (data-model.md RoleSummary). */
export function toSummary(role: Role, scale: Scale, today: string): RoleSummary {
  const levelName = (id: string) => scale.tracks[role.track].levels.find((l) => l.id === id)?.name ?? null;
  return {
    slug: role.slug,
    company: role.company,
    title: role.title,
    track: role.track,
    stage: role.stage,
    levelName: role.levelName,
    level: role.level ? { id: role.level.id, name: levelName(role.level.id), status: role.level.status } : null,
    pending: role.suggestion !== null,
    next: nextDate(role, today),
    lesson: role.lesson,
    archived: role.archived,
  };
}

import type { Story, Track } from '@interview-prep/shared';

/** The story list's filters, kept in the address (contracts/ui.md). */
export interface StoryFilters {
  q: string;
  competency: string;
  track: Track | '';
  role: string;
}

export function filtersOf(params: URLSearchParams): StoryFilters {
  const track = params.get('track');
  return { q: params.get('q') ?? '', competency: params.get('competency') ?? '', track: track === 'em' || track === 'ic' ? track : '', role: params.get('role') ?? '' };
}

/** The address query for `filters`, without empty values. */
export function filterParams(filters: StoryFilters): URLSearchParams {
  return new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== ''));
}

const searchable = (s: Story) => [s.title, s.notes, s.situation, s.task, s.action, s.result, ...s.metrics].join('\n').toLowerCase();

/** The stories matching every filter; the search matches the title, notes, parts and metrics. */
export function filterStories(stories: readonly Story[], f: StoryFilters): Story[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return stories.filter(
    (s) =>
      (f.competency === '' || s.competencies.includes(f.competency)) &&
      (f.track === '' || s.tracks.includes(f.track)) &&
      (f.role === '' || s.roles.includes(f.role)) &&
      words.every((w) => searchable(s).includes(w)),
  );
}

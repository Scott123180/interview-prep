/** A top-level screen in the app navigation. See specs/001-app-shell/data-model.md. */
export interface Destination {
  id: string;
  label: string;
  path: string;
  /** One sentence on what the screen does. */
  purpose: string;
  /** Milestone the screen arrives in; null once it is built. */
  milestone: string | null;
  /** Extra path prefixes (sub-screens) that highlight this item. Nested paths match already. */
  covers: readonly string[];
  /** Shown apart at the bottom of the navigation. */
  bottom: boolean;
}

function destination(id: string, label: string, purpose: string, milestone: string | null, covers: string[] = []): Destination {
  return { id, label, path: `/${id}`, purpose, milestone, covers, bottom: id === 'settings' };
}

/** The wireframe app navigation, in order (docs/wireframes/index.html, `.anav`). */
export const destinations: readonly Destination[] = [
  destination('today', 'Today', "The coach's pick for what to practice next, with coming-up interviews, plan items and readiness by role.", 'M4'),
  destination('roles', 'Roles', "A pipeline of every role you're pursuing, each with its level, interview process, research and timeline.", 'M3', ['/offers']),
  destination('plan', 'Prep plan', 'Your week-by-week plan: a foundation for every role plus an overlay per role, with what changed and why.', 'M4'),
  destination('practice', 'Practice', "Mock interviews: start the coach's pick, or choose the type, level, persona and length yourself.", null, ['/live', '/feedback']),
  destination('question-bank', 'Question bank', 'Browse, search, add and import questions by category, subcategory and collection, all stored as plain files.', null),
  destination('story-bank', 'Story bank', 'Reusable STAR stories mapped to competencies, with a coverage matrix and rehearsal.', 'M6'),
  destination('history', 'History', 'Every session and coach chat by week and role, with replay, attempt comparison and transcript search.', 'M2'),
  destination('coach', 'Coach', 'Talk with your coach by voice or text: ask, check in, debrief, and apply the plan changes it proposes.', 'M4'),
  destination('inbox', 'Inbox', 'Drop or paste job descriptions, emails and notes, and apply or dismiss the suggestions taken from them.', 'M3'),
  destination('settings', 'Settings', 'Where your library lives. AI providers, voices and privacy settings arrive in later milestones.', null),
];

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** The destination a path belongs to, including its sub-screens. */
export function findDestination(pathname: string): Destination | undefined {
  return destinations.find((d) => isUnder(pathname, d.path) || d.covers.some((c) => isUnder(pathname, c)));
}

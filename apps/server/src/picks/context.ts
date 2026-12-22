import type { PlanBody, RoleSummary } from '@interview-prep/shared';
import type { ContentSnapshot } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import type { RoleService } from '../roles/index.ts';

/** What the pick is computed from (research R1); every part comes through a module's public interface. */

export interface Catalog {
  categories: readonly { id: string; name: string; rounds?: readonly string[] | undefined }[];
  questions: readonly { id: string; title: string; category: string }[];
}

/** An active role and its rounds. */
export interface RoleRounds {
  slug: string;
  company: string;
  title: string;
  rounds: readonly { name: string; date: string | null; done: boolean }[];
}

/** The story bank as the pick reads it (019, D-311). */
export interface StoryPicks {
  /** Finished (not draft) stories. */
  stories: readonly { slug: string; title: string; lastRehearsed: string | null }[];
  /** Competencies with no story, in coverage order. */
  gaps: readonly { id: string; name: string }[];
}

export interface PickContext {
  /** The local day. */
  today: string;
  plan: PlanBody;
  /** Active roles only (not archived, not closed). */
  roles: readonly RoleRounds[];
  facts: readonly SessionFact[];
  catalog: Catalog;
  /** Absent without a story bank. */
  stories?: StoryPicks | undefined;
}

export function catalogOf(snapshot: ContentSnapshot): Catalog {
  return {
    categories: snapshot.taxonomy.categories.map((c) => ({ id: c.id, name: c.name, rounds: c.rounds })),
    questions: snapshot.questions.map((q) => ({ id: q.id, title: q.title, category: q.category })),
  };
}

export const isActiveRole = (r: RoleSummary) => !r.archived && r.stage !== 'closed';

/** Active roles with their rounds; a role that cannot be read is left out. */
export async function activeRoleRounds(roles: Pick<RoleService, 'list' | 'get'>): Promise<RoleRounds[]> {
  const active = (await roles.list()).roles.filter(isActiveRole);
  const details = await Promise.all(active.map((r) => roles.get(r.slug).catch(() => undefined)));
  return details.flatMap((d) => (d ? [{ slug: d.role.slug, company: d.role.company, title: d.role.title, rounds: d.role.rounds }] : []));
}

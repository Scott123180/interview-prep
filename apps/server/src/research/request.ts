import type { Role, ScaleTrack } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';

export const RESEARCH_PROMPT_ID = 'research/system';
const REQUEST_PROMPT_ID = 'research/company';
const NOT_GIVEN = 'not given';

export interface RequestFacts {
  role: Role;
  track: ScaleTrack;
  /** The taxonomy's categories (app data), so reported questions can name one. */
  categories: readonly { id: string; name: string }[];
  /** The local day of the run, YYYY-MM-DD. */
  today: string;
}

const appLevel = (role: Role, track: ScaleTrack) => (role.level ? (track.levels.find((l) => l.id === role.level!.id)?.name ?? role.level.id) : 'not set');

/**
 * The request for one role (D-295): the company, title, track, level names and public job
 * description only. Notes, contacts, links, values, the timeline and every personal file stay home.
 */
export function researchRequest(prompts: PromptLoader, { role, track, categories, today }: RequestFacts): Promise<string> {
  return prompts.render(REQUEST_PROMPT_ID, {
    company: role.company,
    title: role.title,
    track_name: track.name,
    level_name: role.levelName ?? NOT_GIVEN,
    app_level: appLevel(role, track),
    job_description: role.jobDescription ?? NOT_GIVEN,
    today,
    categories: categories.map((c) => `- ${c.id}: ${c.name}`).join('\n'),
  });
}

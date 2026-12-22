import type { PracticeRole, RoleDetail, Theme } from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { invalidSetup } from './errors.ts';

/** What a session for a role knows about it (FR-018): only these fields reach the interviewer. */
export interface RoleContext {
  slug: string;
  company: string;
  title: string;
  /** The company's own level name ("M2"), or null. */
  companyLevel: string | null;
  round: string | undefined;
  /** Confirmed themes only (D-154). */
  themes: Theme[];
}

export type RoleLookup = Pick<RoleService, 'get'>;

async function detailOf(roles: RoleLookup, slug: string): Promise<RoleDetail> {
  try {
    return await roles.get(slug);
  } catch (error) {
    if (error instanceof BankError) throw invalidSetup('role', error.message);
    throw error;
  }
}

/** The role a setup names, refused when it is missing, archived, closed or the round is not its own (FR-008). */
export async function resolveRole(roles: RoleLookup | undefined, choice: PracticeRole): Promise<RoleContext> {
  if (!roles) throw invalidSetup('role', 'Roles are not available.');
  const { role, themes } = await detailOf(roles, choice.slug);
  if (role.archived) throw invalidSetup('role', `${role.company} is archived. Pick another role or General.`);
  if (role.stage === 'closed') throw invalidSetup('role', `${role.company} is closed. Pick another role or General.`);
  if (choice.round !== undefined && !role.rounds.some((r) => r.name === choice.round)) {
    throw invalidSetup('role', `"${choice.round}" is not a round of ${role.company}.`);
  }
  return {
    slug: role.slug,
    company: role.company,
    title: role.title,
    companyLevel: role.levelName,
    round: choice.round,
    themes: themes?.status === 'confirmed' ? themes.themes : [],
  };
}

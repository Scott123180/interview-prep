import { type CompanyValue, type Rubric, type SessionView, VALUES_TYPES } from '@interview-prep/shared';

export const COMPANY_VALUES_ID = 'company-values';

/** A role's accepted values, as grading reads them (018). */
export interface RoleValues {
  company: string;
  values: CompanyValue[];
}

/** The values that apply to this session: a behavioral or people-management session for a role with values (D-284). */
export function valuesFor(session: SessionView, role: RoleValues | undefined): RoleValues | undefined {
  if (!session.setup.role || !role || role.values.length === 0) return undefined;
  return VALUES_TYPES.includes(session.setup.type) ? role : undefined;
}

const line = (v: CompanyValue) => (v.description ? `${v.name}: ${v.description}` : v.name);

/** The rubric with one appended "Company values" dimension (research R6, D-290). */
export function withCompanyValues(rubric: Rubric, role: RoleValues): Rubric {
  const description = `How the answers show ${role.company}'s stated values: ${role.values.map((v) => v.name).join('; ')}.`;
  return { ...rubric, dimensions: [...rubric.dimensions, { id: COMPANY_VALUES_ID, name: 'Company values', description, signals: role.values.map(line) }] };
}

/** The grader request's `company_values` section; empty when no values apply. */
export function companyValuesText(role: RoleValues | undefined): string {
  if (!role) return '';
  return [
    `# Company values (${role.company})`,
    '',
    `This mock practices for ${role.company}. Score the rubric dimension "${COMPANY_VALUES_ID}" on how well the answers show these stated values; the candidate does not need to name them.`,
    '',
    ...role.values.map((v) => `- ${line(v)}`),
  ].join('\n');
}

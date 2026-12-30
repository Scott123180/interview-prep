import { KIND_FIELDS, STAGE_LABELS, STAGES, type Suggestion } from '@interview-prep/shared';

/** One input of a suggestion's Edit form. */
export interface EditField {
  name: string;
  label: string;
  type: 'text' | 'date' | 'email' | 'select' | 'textarea' | 'checkbox';
  options?: { value: string; label: string }[];
}

/** Form values: text inputs as strings, the checkbox as "true" / "". */
export type EditValues = Record<string, string>;

const TRACKS = [{ value: 'em', label: 'EM' }, { value: 'ic', label: 'IC' }];
const STAGE_OPTIONS = STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }));

const FIELDS: Record<Exclude<Suggestion['kind'], 'questions'>, EditField[]> = {
  'new-role': [
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'track', label: 'Track', type: 'select', options: TRACKS },
    { name: 'levelName', label: 'Their level name', type: 'text' },
    { name: 'jobDescription', label: 'Use this text as the job description', type: 'checkbox' },
  ],
  stage: [{ name: 'stage', label: 'Stage', type: 'select', options: STAGE_OPTIONS }],
  round: [{ name: 'name', label: 'Round', type: 'text' }, { name: 'date', label: 'Date', type: 'date' }],
  contact: [{ name: 'name', label: 'Name', type: 'text' }, { name: 'relation', label: 'Relation', type: 'text' }, { name: 'email', label: 'Email', type: 'email' }],
  'level-name': [{ name: 'levelName', label: 'Their level name', type: 'text' }],
  note: [{ name: 'text', label: 'Note', type: 'textarea' }],
  'story-candidate': [
    { name: 'title', label: 'Story title', type: 'text' },
    { name: 'situation', label: 'Situation', type: 'textarea' },
    { name: 'task', label: 'Task', type: 'textarea' },
    { name: 'action', label: 'Action', type: 'textarea' },
    { name: 'result', label: 'Result', type: 'textarea' },
  ],
  offer: [
    { name: 'levelName', label: 'Their level name', type: 'text' },
    { name: 'currency', label: 'Currency', type: 'text' },
    { name: 'base', label: 'Base', type: 'text' },
    { name: 'bonusPercent', label: 'Bonus target (%)', type: 'text' },
    { name: 'equityKind', label: 'Equity', type: 'select', options: [{ value: '', label: 'Not given' }, { value: 'rsu', label: 'RSUs' }, { value: 'options', label: 'Options' }] },
    { name: 'equityValue', label: 'Grant value', type: 'text' },
    { name: 'equityShares', label: 'Shares', type: 'text' },
    { name: 'equityPercent', label: 'Percent of company', type: 'text' },
    { name: 'strike', label: 'Strike price', type: 'text' },
    { name: 'vestingYears', label: 'Vesting years', type: 'text' },
    { name: 'cliffMonths', label: 'Cliff (months)', type: 'text' },
    { name: 'signOn', label: 'Sign-on', type: 'text' },
    { name: 'teamName', label: 'Team name', type: 'text' },
    { name: 'teamSize', label: 'Team size', type: 'text' },
    { name: 'decideBy', label: 'Decide by', type: 'date' },
  ],
};

/** The inputs of a suggestion's Edit form (none for questions, which are reviewed in Import). */
export const editFieldsOf = (s: Suggestion): EditField[] => (s.kind === 'questions' ? [] : FIELDS[s.kind]);

/** The suggestion's values as form strings. */
export function editValuesOf(s: Suggestion): EditValues {
  const record = s as unknown as Record<string, unknown>;
  return Object.fromEntries(editFieldsOf(s).map((f) => [f.name, f.type === 'checkbox' ? (record[f.name] ? 'true' : '') : String(record[f.name] ?? '')]));
}

/** The edit body: blank optional fields become null, the checkbox a boolean. */
export function editBody(s: Suggestion, values: EditValues): Record<string, unknown> {
  return Object.fromEntries(editFieldsOf(s).map((f) => [f.name, f.type === 'checkbox' ? values[f.name] === 'true' : values[f.name]?.trim() || null]));
}

/** Field → message, checked with the same rules as the server (FR-018). */
export function editErrors(s: Suggestion, values: EditValues): Record<string, string> {
  if (s.kind === 'questions') return {};
  const parsed = KIND_FIELDS[s.kind].safeParse(editBody(s, values));
  if (parsed.success) return {};
  return Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0] ?? 'form'), i.message === 'Invalid input: expected string, received null' ? 'Required.' : i.message]));
}

import { type FileIssue, type LevelMapping, type LevelSuggestion, type Role, type RoleFile, RoleFileSchema } from '@interview-prep/shared';
import { parseDocument, stringify } from 'yaml';
import type { z } from 'zod';

export const ROLE_FILE = 'role.yaml';
export const TIMELINE_FILE = 'timeline.jsonl';

export type RoleRead = { ok: true; role: Role } | { ok: false; issue: FileIssue };

const WHOLE_FILE = '(file)';
const orNull = <T>(value: T | undefined): T | null => value ?? null;

function issueOf(file: string, error: z.ZodError, input: unknown): FileIssue {
  const issue = error.issues[0]!;
  const field = issue.path.length > 0 ? issue.path.map(String).join('.') : WHOLE_FILE;
  const missing = issue.code === 'invalid_type' && issue.path.length > 0 && (input as Record<string, unknown>)[String(issue.path[0])] === undefined;
  return { file, field, message: missing ? 'Required.' : issue.message };
}

function suggestionOf(s: NonNullable<RoleFile['suggestion']>): LevelSuggestion {
  return { id: s.id, confidence: s.confidence, rationale: s.rationale, evidence: s.evidence, forLevelName: orNull(s.for_level_name), at: s.at };
}

function levelOf(l: NonNullable<RoleFile['level']>): LevelMapping {
  return {
    id: l.id, status: l.status, setBy: l.set_by, confidence: orNull(l.confidence), rationale: orNull(l.rationale),
    evidence: l.evidence, forLevelName: orNull(l.for_level_name), at: l.at, confirmedAt: orNull(l.confirmed_at),
  };
}

/** The file (snake_case) as the API's Role (camelCase), named by its folder (D-123). */
export function toRole(file: RoleFile, slug: string): Role {
  return {
    slug, company: file.company, title: file.title, track: file.track, levelName: orNull(file.level_name),
    level: file.level ? levelOf(file.level) : null, suggestion: file.suggestion ? suggestionOf(file.suggestion) : null,
    stage: file.stage, applied: orNull(file.applied), next: orNull(file.next),
    rounds: file.rounds.map((r) => ({ name: r.name, date: orNull(r.date), done: r.done })),
    contacts: file.contacts.map((c) => ({ name: c.name, relation: orNull(c.relation), email: orNull(c.email) })),
    links: file.links, values: file.values, jobDescription: orNull(file.job_description), notes: orNull(file.notes), lesson: orNull(file.lesson),
    archived: file.archived, created: orNull(file.created), updated: orNull(file.updated),
  };
}

/** Parse and validate one `role.yaml`; problems name the file and the field (constitution IV). */
export function readRoleText(text: string, file: string, slug: string): RoleRead {
  const document = parseDocument(text);
  if (document.errors.length > 0) return { ok: false, issue: { file, field: WHOLE_FILE, message: `Not valid YAML: ${document.errors[0]!.message}` } };
  const data: unknown = document.toJS();
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, issue: { file, field: WHOLE_FILE, message: 'Expected company, title, track and the other role fields.' } };
  const parsed = RoleFileSchema.safeParse(data);
  return parsed.success ? { ok: true, role: toRole(parsed.data, slug) } : { ok: false, issue: issueOf(file, parsed.error, data) };
}

/** Drop null, undefined and empty-list values so the file only holds what is set. */
function compact(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)));
}

const suggestionFile = (s: LevelSuggestion) => compact({ id: s.id, confidence: s.confidence, rationale: s.rationale, evidence: s.evidence, for_level_name: s.forLevelName, at: s.at });
const levelFile = (l: LevelMapping) =>
  compact({ id: l.id, status: l.status, set_by: l.setBy, confidence: l.confidence, rationale: l.rationale, evidence: l.evidence, for_level_name: l.forLevelName, at: l.at, confirmed_at: l.confirmedAt });

/** The role as `role.yaml` text (contracts/files.md key order). */
export function renderRoleFile(role: Role): string {
  const file = compact({
    company: role.company, title: role.title, track: role.track, level_name: role.levelName,
    level: role.level ? levelFile(role.level) : null, suggestion: role.suggestion ? suggestionFile(role.suggestion) : null,
    stage: role.stage, applied: role.applied, next: role.next,
    rounds: role.rounds.map((r) => compact({ ...r })), contacts: role.contacts.map((c) => compact({ ...c })), links: role.links,
    values: role.values.map((v) => compact({ ...v })),
    job_description: role.jobDescription, notes: role.notes, lesson: role.lesson,
    archived: role.archived, created: role.created, updated: role.updated,
  });
  return stringify(file, { lineWidth: 0 });
}

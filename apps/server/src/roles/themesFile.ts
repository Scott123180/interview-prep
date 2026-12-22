import { createHash } from 'node:crypto';
import { type FileIssue, type RoleThemes, type ThemesFile, ThemesFileSchema } from '@interview-prep/shared';
import { parseDocument, stringify } from 'yaml';

/** `roles/<slug>/themes.yaml` (specs/011-practice-for-role/contracts/files.md). */
export const THEMES_FILE = 'themes.yaml';

export type ThemesRead = { ok: true; themes: RoleThemes } | { ok: false; issue: FileIssue };

const WHOLE_FILE = '(file)';
const orNull = <T>(value: T | undefined): T | null => value ?? null;

/** The fingerprint of a job description (D-157): 16 hex characters of SHA-256 of the trimmed text. */
export function jdFingerprint(jobDescription: string | null): string | null {
  return jobDescription === null ? null : createHash('sha256').update(jobDescription.trim()).digest('hex').slice(0, 16);
}

function toThemes(file: ThemesFile): RoleThemes {
  return {
    status: file.status,
    themes: file.themes.map((t) => ({ name: t.name, keywords: t.keywords, quote: orNull(t.quote), setBy: t.set_by })),
    extractedWith: orNull(file.extracted_with),
    extractedAt: orNull(file.extracted_at),
    confirmedAt: orNull(file.confirmed_at),
    jobDescriptionHash: orNull(file.job_description_hash),
    leftOut: file.left_out,
  };
}

/** Parse and validate one `themes.yaml`; problems name the file and the field (constitution IV). */
export function readThemesText(text: string, file: string): ThemesRead {
  const document = parseDocument(text);
  if (document.errors.length > 0) return { ok: false, issue: { file, field: WHOLE_FILE, message: `Not valid YAML: ${document.errors[0]!.message}` } };
  const data: unknown = document.toJS();
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, issue: { file, field: WHOLE_FILE, message: 'Expected status and themes.' } };
  const parsed = ThemesFileSchema.safeParse(data);
  if (parsed.success) return { ok: true, themes: toThemes(parsed.data) };
  const issue = parsed.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.map(String).join('.') || WHOLE_FILE, message: issue.message } };
}

const compact = (record: Record<string, unknown>) => Object.fromEntries(Object.entries(record).filter(([, v]) => v !== null && v !== undefined));

/** The themes as `themes.yaml` text (contracts/files.md key order). */
export function renderThemesFile(themes: RoleThemes): string {
  const file = compact({
    status: themes.status,
    extracted_with: themes.extractedWith,
    extracted_at: themes.extractedAt,
    confirmed_at: themes.confirmedAt,
    job_description_hash: themes.jobDescriptionHash,
    left_out: themes.leftOut,
    themes: themes.themes.map((t) => compact({ name: t.name, keywords: t.keywords, quote: t.quote, set_by: t.setBy })),
  });
  return stringify(file, { lineWidth: 0 });
}

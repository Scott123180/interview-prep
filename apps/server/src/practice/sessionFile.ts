import { parseTranscript, renderTranscript, type SessionFrontMatter, SessionFrontMatterSchema, type TranscriptEntry } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { parseFrontMatter } from '../content/index.ts';

/** One session file's contents (contracts/files.md). */
export interface SessionRecord {
  frontMatter: SessionFrontMatter;
  entries: TranscriptEntry[];
  titles: string[];
}

export interface SessionIssue {
  file: string;
  field: string;
  message: string;
}

/** The whole `session.md`: YAML front matter, then the readable transcript (D-082). */
export function renderSessionFile(record: SessionRecord & { typeName: string }): string {
  const { id, started, ended, delivery, ...rest } = record.frontMatter;
  // Typed-only sessions keep the 006 file shape: no empty delivery list.
  const ordered = { id, started, ...(ended ? { ended } : {}), ...rest, ...(delivery.length > 0 ? { delivery } : {}) };
  const yaml = stringify(ordered, { flowCollectionPadding: false, collectionStyle: 'any' });
  return `---\n${yaml}---\n${renderTranscript(record.typeName, record.entries, record.titles)}`;
}

export type SessionRead = { ok: true; record: SessionRecord } | { ok: false; issue: SessionIssue };

/** Parse and validate a session file; a problem names the file and the field (FR-029). */
export function readSessionText(text: string, file: string): SessionRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return { ok: false, issue: { file, field: '(file)', message: parsed.message } };
  const front = SessionFrontMatterSchema.safeParse(parsed.data);
  if (!front.success) {
    const issue = front.error.issues[0]!;
    return { ok: false, issue: { file, field: issue.path.join('.') || '(front matter)', message: issue.message } };
  }
  const transcript = parseTranscript(parsed.body);
  if (!transcript.ok) return { ok: false, issue: { file, field: `transcript: line ${transcript.line}`, message: transcript.message } };
  return { ok: true, record: { frontMatter: front.data, entries: transcript.entries, titles: transcript.titles } };
}

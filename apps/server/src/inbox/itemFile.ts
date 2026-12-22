import { type FileIssue, type InboxItem, type ItemFile, ItemFileSchema, type Suggestion, snakeKeys } from '@interview-prep/shared';
import { stringify } from 'yaml';
import type { z } from 'zod';
import { parseFrontMatter, slugify } from '../content/index.ts';

export type ItemRead = { ok: true; item: InboxItem } | { ok: false; issue: FileIssue } | { ok: false; notItem: true };

const WHOLE_FILE = '(file)';
const ID_MAX = 50;

function issueOf(file: string, error: z.ZodError): FileIssue {
  const issue = error.issues[0]!;
  return { file, field: issue.path.length > 0 ? issue.path.map(String).join('.') : WHOLE_FILE, message: issue.message };
}

function toItem(data: ItemFile, id: string, file: string, text: string): InboxItem {
  return {
    id, title: data.title, source: data.source, fileName: data.file_name ?? null, received: data.received, status: data.status,
    role: data.role ?? null, roleQuote: data.role_quote ?? null, extraction: data.extraction ?? null, suggestions: data.suggestions, text, file,
  };
}

/** One `inbox/<id>.md`: an item, a file that is not an item (no `received`), or an issue naming the field (D-137). */
export function readItemText(text: string, file: string, id: string): ItemRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return /^\uFEFF?---/.test(text) && /\breceived\s*:/.test(text) ? { ok: false, issue: { file, field: WHOLE_FILE, message: parsed.message } } : { ok: false, notItem: true };
  if (parsed.data.received === undefined) return { ok: false, notItem: true };
  const data = ItemFileSchema.safeParse(parsed.data);
  return data.success ? { ok: true, item: toItem(data.data, id, file, parsed.body) } : { ok: false, issue: issueOf(file, data.error) };
}

function suggestionFile(s: Suggestion): Record<string, unknown> {
  const fields = snakeKeys(s);
  if (s.kind === 'questions') fields.questions = s.questions.map((q) => snakeKeys(q));
  return fields;
}

/** The item as Markdown: front matter (null values left out) and the text as the body. */
export function renderItemFile(item: InboxItem): string {
  const front = snakeKeys({
    title: item.title, source: item.source, fileName: item.fileName, received: item.received, status: item.status,
    role: item.role, roleQuote: item.roleQuote, extraction: item.extraction,
  });
  if (item.suggestions.length > 0) front.suggestions = item.suggestions.map(suggestionFile);
  return `---\n${stringify(front, { lineWidth: 0 })}---\n${item.text}\n`;
}

function base(title: string): string {
  const slug = slugify(title.normalize('NFD').replace(/\p{M}/gu, ''));
  if (slug.length <= ID_MAX) return slug || 'item';
  const cut = slug.slice(0, ID_MAX);
  return cut.slice(0, cut.lastIndexOf('-') > 0 ? cut.lastIndexOf('-') : ID_MAX).replace(/-+$/, '');
}

/** `<YYYY-MM-DD>-<slug of the title>`, numbered while `taken`. */
export function itemId(day: string, title: string, taken: (id: string) => boolean): string {
  const id = `${day}-${base(title)}`;
  if (!taken(id)) return id;
  let n = 2;
  while (taken(`${id}-${n}`)) n += 1;
  return `${id}-${n}`;
}

/** `YYYY-MM-DD` in local time. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

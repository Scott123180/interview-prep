import { basename, extname } from 'node:path';
import {
  CollectionFileSchema,
  summarizeProblem,
  type Collection,
  type LoadIssue,
  type Persona,
  PersonaFrontMatterSchema,
  type Question,
  QuestionFrontMatterSchema,
  type QuestionFrontMatter,
  type Rubric,
  RubricFileSchema,
  type Scale,
  ScaleFileSchema,
  type Taxonomy,
  TaxonomyFileSchema,
} from '@interview-prep/shared';
import matter from 'gray-matter';
import { parse as parseYamlText } from 'yaml';
import type { z } from 'zod';
import { type FileRef, fileIssue, WHOLE_FILE, zodIssues } from './issues.ts';

/** A content file read from disk. */
export interface SourceFile extends FileRef {
  text: string;
}

/** `value` is set only when the file has no errors. */
export interface Parsed<T> {
  value?: T;
  issues: LoadIssue[];
}

const TITLE_MAX = 120;
// One YAML parser (YAML 1.2 core schema) for config and content files (research R1).
// Front matter is YAML only: gray-matter would otherwise pick an engine from the opening line
// (`---js` runs the block through eval, `---json` through JSON.parse).
const notYaml = () => {
  throw new Error('Front matter must be YAML: start the file with a line of just "---".');
};
const MATTER_OPTIONS = {
  engines: { yaml: (text: string) => (parseYamlText(text) ?? {}) as object, javascript: notYaml, json: notYaml, coffee: notYaml },
};
const BOM = /^\uFEFF/;

const failed = <T>(issues: LoadIssue[]): Parsed<T> => ({ issues });

/** The id rule for names: `Handling a Deadline (v2)` → `handling-a-deadline-v2`; '' when nothing is left. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** `My Question (v2).md` → `my-question-v2`. May return '' when nothing usable is left. */
export function idFromFileName(path: string): string {
  return slugify(basename(path, extname(path)));
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Empty YAML values (`tags:`) count as missing, so defaults apply. */
function withoutNulls(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== null));
}

function notMapping(src: SourceFile, what: string): LoadIssue {
  return fileIssue(src, WHOLE_FILE, `The ${what} must be a list of "key: value" lines.`);
}

export type FrontMatterResult = { ok: true; data: Record<string, unknown>; body: string } | { ok: false; message: string };

/**
 * Parsed front matter by file text (034, D-544). Every snapshot rebuild re-reads the whole bank, and
 * the coding problems' test data makes YAML parsing most of a rebuild; unchanged files now parse
 * once per process. Callers get a structured clone, so a change to one result never reaches another.
 */
const FRONT_MATTER_MEMO = new Map<string, { data: Record<string, unknown>; body: string }>();
const FRONT_MATTER_MEMO_MAX = 4000;

/** Split a Markdown file into its YAML front matter (empty values dropped) and trimmed body. */
export function parseFrontMatter(raw: string): FrontMatterResult {
  const known = FRONT_MATTER_MEMO.get(raw);
  if (known) return { ok: true, data: structuredClone(known.data), body: known.body };
  const result = parseFrontMatterText(raw);
  if (result.ok) {
    if (FRONT_MATTER_MEMO.size >= FRONT_MATTER_MEMO_MAX) FRONT_MATTER_MEMO.delete(FRONT_MATTER_MEMO.keys().next().value!);
    FRONT_MATTER_MEMO.set(raw, { data: structuredClone(result.data), body: result.body });
  }
  return result;
}

function parseFrontMatterText(raw: string): FrontMatterResult {
  // Editors on Windows may save a byte-order mark; matter.test does not skip it.
  const text = raw.replace(BOM, '');
  if (!matter.test(text)) return { ok: false, message: 'Missing front matter: start the file with a block between two "---" lines.' };
  try {
    const { data, content } = matter(text, MATTER_OPTIONS);
    if (!isMapping(data)) return { ok: false, message: 'The front matter must be a list of "key: value" lines.' };
    return { ok: true, data: withoutNulls(data), body: content.trim() };
  } catch (error) {
    return { ok: false, message: `The front matter is not valid YAML: ${(error as Error).message}` };
  }
}

function readMarkdown(src: SourceFile): Parsed<{ data: Record<string, unknown>; body: string }> {
  const parsed = parseFrontMatter(src.text);
  return parsed.ok ? { value: { data: parsed.data, body: parsed.body }, issues: [] } : failed([fileIssue(src, WHOLE_FILE, parsed.message)]);
}

function readYaml(src: SourceFile): Parsed<Record<string, unknown>> {
  try {
    const data: unknown = parseYamlText(src.text);
    return isMapping(data) ? { value: withoutNulls(data), issues: [] } : failed([notMapping(src, 'file')]);
  } catch (error) {
    return failed([fileIssue(src, WHOLE_FILE, `The file is not valid YAML: ${(error as Error).message}`)]);
  }
}

function validate<S extends z.ZodType>(schema: S, data: Record<string, unknown>, src: SourceFile): Parsed<z.output<S>> {
  const result = schema.safeParse(data);
  return result.success ? { value: result.data, issues: [] } : failed(zodIssues(src, result.error, data));
}

/** The explicit id, else one derived from the file name; an issue when neither works. */
function resolveId(src: SourceFile, explicit: string | undefined, data: Record<string, unknown>): Parsed<string> {
  if (explicit !== undefined || data.id !== undefined) return explicit === undefined ? { issues: [] } : { value: explicit, issues: [] };
  const id = idFromFileName(src.path);
  return id ? { value: id, issues: [] } : failed([fileIssue(src, 'id', 'Add an id: the file name has no letters or digits to make one from.')]);
}

/** Validate `data` and resolve its id; both sets of issues are reported together. */
function validateWithId<S extends z.ZodType<{ id?: string | undefined }>>(schema: S, data: Record<string, unknown>, src: SourceFile) {
  const parsed = validate(schema, data, src);
  const id = resolveId(src, parsed.value?.id, data);
  const issues = [...parsed.issues, ...id.issues];
  return issues.length > 0 || !parsed.value || !id.value ? failed<{ fields: z.output<S>; id: string }>(issues) : { value: { fields: parsed.value, id: id.value }, issues };
}

function located(src: SourceFile) {
  return { origin: src.origin, path: src.path, file: src.file };
}

function titleFrom(text: string): string {
  const line = text.split('\n').find((l) => l.trim() !== '') ?? '';
  const title = line.replace(/^#+\s*/, '').trim();
  return title.length > TITLE_MAX ? `${title.slice(0, TITLE_MAX - 1).trimEnd()}…` : title;
}

function toQuestion(src: SourceFile, id: string, fm: QuestionFrontMatter, text: string): Question {
  const { follow_ups, starter_code, title, source_url, coding, why_asked, ...rest } = fm;
  const question: Question = {
    ...rest,
    id,
    title: title ?? titleFrom(text),
    text,
    followUps: follow_ups,
    source: fm.source ?? (src.origin === 'built-in' ? 'built-in' : 'mine'),
    ...located(src),
  };
  if (why_asked !== undefined) question.whyAsked = why_asked;
  if (starter_code !== undefined) question.starterCode = starter_code;
  if (source_url !== undefined) question.sourceUrl = source_url;
  // Hidden tests and hints stay in the file; the session reads them when it starts (021).
  if (coding !== undefined) question.coding = summarizeProblem(coding);
  return question;
}

export function parseQuestion(src: SourceFile): Parsed<Question> {
  const doc = readMarkdown(src);
  if (!doc.value) return failed(doc.issues);
  const result = validateWithId(QuestionFrontMatterSchema, doc.value.data, src);
  const issues = doc.value.body ? result.issues : [...result.issues, fileIssue(src, 'text', 'Write the question below the front matter; the text is empty.')];
  if (issues.length > 0 || !result.value) return failed(issues);
  return { value: toQuestion(src, result.value.id, result.value.fields, doc.value.body), issues };
}

export function parsePersona(src: SourceFile): Parsed<Persona> {
  const doc = readMarkdown(src);
  if (!doc.value) return failed(doc.issues);
  const result = validateWithId(PersonaFrontMatterSchema, doc.value.data, src);
  if (!result.value) return failed(result.issues);
  const { small_talk: smallTalk, ...fields } = result.value.fields;
  return { value: { ...fields, ...(smallTalk ? { smallTalk } : {}), id: result.value.id, description: doc.value.body, ...located(src) }, issues: [] };
}

export function parseRubric(src: SourceFile): Parsed<Rubric> {
  const doc = readYaml(src);
  const result = doc.value ? validateWithId(RubricFileSchema, doc.value, src) : failed<never>(doc.issues);
  return result.value ? { value: { ...result.value.fields, id: result.value.id, ...located(src) }, issues: [] } : failed(result.issues);
}

export function parseCollection(src: SourceFile): Parsed<Collection> {
  const doc = readYaml(src);
  const result = doc.value ? validateWithId(CollectionFileSchema, doc.value, src) : failed<never>(doc.issues);
  return result.value ? { value: { ...result.value.fields, id: result.value.id, ...located(src) }, issues: [] } : failed(result.issues);
}

export function parseTaxonomy(src: SourceFile): Parsed<Taxonomy> {
  const doc = readYaml(src);
  return doc.value ? validate(TaxonomyFileSchema, doc.value, src) : failed(doc.issues);
}

export function parseScale(src: SourceFile): Parsed<Scale> {
  const doc = readYaml(src);
  return doc.value ? validate(ScaleFileSchema, doc.value, src) : failed(doc.issues);
}

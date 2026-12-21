import { extname } from 'node:path';
import { parse as parseCsv } from 'csv-parse/sync';
import { parseDocument } from 'yaml';
import { parseFrontMatter } from '../content/index.ts';

/** One question-shaped value from a file, or a problem with that one item. */
export interface Entry {
  location?: string;
  raw?: Record<string, unknown>;
  error?: string;
}

/** The entries of one file, or one problem with the whole file. */
export interface FileEntries {
  entries?: Entry[];
  error?: string;
}

const SHAPE = 'List the questions, or give a "questions" list or one question with a "text" field.';
const NOT_A_QUESTION = 'Each item must be a question with "key: value" fields.';

const isMapping = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const failed = (error: string): FileEntries => ({ error });

function readMarkdown(text: string): FileEntries {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return failed(parsed.message);
  return { entries: [{ raw: { ...parsed.data, text: parsed.body || parsed.data.text } }] };
}

/** Plain data from a YAML or JSON file: a list, `{ questions: [...] }`, or one question. */
function entriesOf(data: unknown): FileEntries {
  const items = Array.isArray(data) ? data : isMapping(data) && Array.isArray(data.questions) ? data.questions : undefined;
  if (items) return { entries: items.map((item, i) => (isMapping(item) ? { location: `item ${i + 1}`, raw: item } : { location: `item ${i + 1}`, error: NOT_A_QUESTION })) };
  return isMapping(data) ? { entries: [{ raw: data }] } : failed(SHAPE);
}

function readYaml(text: string): FileEntries {
  try {
    // Core schema, no custom types; unknown tags stay plain strings; alias expansion is capped.
    const doc = parseDocument(text, { schema: 'core', logLevel: 'silent' });
    if (doc.errors.length > 0) throw doc.errors[0]!;
    return entriesOf(doc.toJS({ maxAliasCount: 100 }));
  } catch (error) {
    return failed(`The file is not valid YAML: ${(error as Error).message}`);
  }
}

function readJson(text: string): FileEntries {
  try {
    return entriesOf(JSON.parse(text.replace(/^\uFEFF/, '')));
  } catch (error) {
    return failed(`The file is not valid JSON: ${(error as Error).message}`);
  }
}

function readCsv(text: string): FileEntries {
  let records: string[][];
  try {
    records = parseCsv(text, { bom: true, skip_empty_lines: true, relax_column_count: true });
  } catch (error) {
    return failed(`The file is not valid CSV: ${(error as Error).message}`);
  }
  const header = (records[0] ?? []).map((h) => h.trim().toLowerCase());
  if (!header.includes('text') && !header.includes('question')) return failed('Add a header row with a "text" (or "question") column.');
  const entries = records.slice(1).map((cells, i) => ({ location: `row ${i + 2}`, raw: Object.fromEntries(header.map((h, c) => [h, cells[c] ?? ''])) }));
  return { entries };
}

const READERS: Record<string, (text: string) => FileEntries> = { '.md': readMarkdown, '.yaml': readYaml, '.yml': readYaml, '.json': readJson, '.csv': readCsv };

/** The entries of a supported file, read as plain data: nothing in it is ever run (research R2). */
export function readEntries(path: string, text: string): FileEntries {
  const reader = READERS[extname(path).toLowerCase()];
  return reader ? reader(text) : failed('Not a .md, .yaml, .yml, .json or .csv file.');
}

/** Whether the importer reads files with this name. */
export const isSupported = (path: string) => extname(path).toLowerCase() in READERS;

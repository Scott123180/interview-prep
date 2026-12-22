import { type FieldError, IMPORT_LIMITS, type ImportFile, type ImportProblem, type ImportRow, type PreviewResponse, type Question, type QuestionDraft, type Taxonomy } from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';
import { guessCategory } from './categorize.ts';
import { createDuplicateFinder, type DuplicateFinder } from './duplicates.ts';
import { type Entry, isSupported, readEntries } from './formats.ts';
import { toRecord } from './records.ts';

/** What a preview reads from the app: the taxonomy, the questions for duplicates, and the writer's field check. */
export interface PreviewDeps {
  taxonomy: Taxonomy;
  questions: readonly Pick<Question, 'id' | 'title' | 'text'>[];
  check: (draft: QuestionDraft) => FieldError[];
}

const NOT_SUPPORTED = 'Not a .md, .yaml, .yml, .json or .csv file.';
const TOO_BIG = 'The file is larger than 1 MB, the most one import reads.';
/** Draft field names as they appear in files. */
const FILE_KEY: Record<string, string> = { followUps: 'follow_ups' };

const isHidden = (path: string) => path.split(/[\\/]/).some((part) => part.startsWith('.'));
const bytes = (text: string) => Buffer.byteLength(text, 'utf8');
const tooLarge = (message: string) => new BankError('too_large', message, 413);

/** The draft's problems from the writer's check; a draft without a category is checked with a stand-in one. */
function fieldProblems(deps: PreviewDeps, draft: ImportRow['draft'] & object): ImportProblem[] {
  const first = deps.taxonomy.categories.find((c) => c.subcategories.length > 0);
  const standIn = draft.category === undefined;
  const checked = { ...draft, category: draft.category ?? first?.id ?? '', subcategory: draft.subcategory ?? first?.subcategories[0]?.id ?? '' };
  return deps
    .check(checked)
    .filter((e) => !(standIn && (e.field === 'category' || e.field === 'subcategory')))
    .map((e) => ({ field: FILE_KEY[e.field] ?? e.field, message: e.message }));
}

/** Builds rows with consecutive keys and one duplicate finder per preview. */
function rowBuilder(deps: PreviewDeps, finder: DuplicateFinder) {
  let n = 0;
  const base = (file: string, location: string | undefined) => ({ key: `r${++n}`, file, ...(location ? { location } : {}) });
  const problem = (file: string, location: string | undefined, status: 'error' | 'skipped', message: string): ImportRow => ({ ...base(file, location), status, errors: [{ message }] });

  function question(file: string, location: string | undefined, raw: Record<string, unknown>): ImportRow {
    const row = base(file, location);
    const record = toRecord(raw);
    const { note, guess, category, subcategory } = guessCategory(deps.taxonomy, record.draft);
    const { category: _c, subcategory: _s, ...rest } = record.draft;
    const draft = { ...rest, ...(category && subcategory ? { category, subcategory } : {}) };
    const errors = record.errors.length > 0 ? record.errors : fieldProblems(deps, draft);
    if (errors.length > 0) return { ...row, status: 'error', errors };
    const duplicateOf = finder.match(row.key, location ? `${file} ${location}` : file, draft.text);
    const status = duplicateOf ? 'duplicate' : guess === 'none' ? 'needs-category' : 'new';
    return { ...row, status, draft, guess, ...(note ? { note } : {}), ...(duplicateOf ? { duplicateOf } : {}), errors: [] };
  }

  const entry = (file: string, e: Entry) => (e.raw ? question(file, e.location, e.raw) : problem(file, e.location, 'error', e.error ?? 'Unreadable item.'));
  return { problem, entry };
}

/** The entries of each readable file, or the problem that stops it being read. */
function readFiles(files: readonly ImportFile[]) {
  return files.map((f) => {
    if (!isSupported(f.path)) return { file: f, skipped: NOT_SUPPORTED };
    if (f.size > IMPORT_LIMITS.maxFileBytes || (f.text !== undefined && bytes(f.text) > IMPORT_LIMITS.maxFileBytes)) return { file: f, error: TOO_BIG };
    if (f.text === undefined) return { file: f, error: 'The file could not be read.' };
    const read = readEntries(f.path, f.text);
    return read.entries ? { file: f, entries: read.entries } : { file: f, error: read.error ?? 'The file could not be read.' };
  });
}

function checkBatchSize(files: readonly ImportFile[]): void {
  const total = files.reduce((sum, f) => sum + (f.text === undefined ? 0 : bytes(f.text)), 0);
  if (total > IMPORT_LIMITS.maxBatchBytes) throw tooLarge('These files hold more than 5 MB of text, the most one import reads. Import them in smaller groups.');
}

/** One row per question found or problem, in file order (FR-007 to FR-016). Throws `too_large` over the batch limits. */
export function previewFiles(files: readonly ImportFile[], deps: PreviewDeps): PreviewResponse {
  const visible = files.filter((f) => !isHidden(f.path));
  checkBatchSize(visible);
  const read = readFiles(visible);
  const entryCount = read.reduce((sum, r) => sum + (r.entries?.length ?? 0), 0);
  if (entryCount > IMPORT_LIMITS.maxQuestions) throw tooLarge(`These files hold ${entryCount} questions; one import takes at most 1,000 questions. Import them in smaller groups.`);
  const build = rowBuilder(deps, createDuplicateFinder(deps.questions));
  const rows = read.flatMap((r) => {
    if (r.skipped) return [build.problem(r.file.path, undefined, 'skipped', r.skipped)];
    if (!r.entries) return [build.problem(r.file.path, undefined, 'error', r.error ?? 'The file could not be read.')];
    return r.entries.map((e) => build.entry(r.file.path, e));
  });
  return { rows, fileCount: read.filter((r) => !r.skipped).length, questionCount: rows.filter((r) => r.draft).length };
}

/** A question found in pasted text or an inbox item (D-145); the category is the AI's guess. */
export interface FoundEntry {
  text: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
}

/** Review rows for found questions, built like a file's rows (location "question N"). */
export function previewEntries(label: string, entries: readonly FoundEntry[], deps: PreviewDeps): PreviewResponse {
  const build = rowBuilder(deps, createDuplicateFinder(deps.questions));
  const rows = entries.map((e, i) => build.entry(label, { location: `question ${i + 1}`, raw: { text: e.text, category: e.category, subcategory: e.subcategory, tags: e.tags } }));
  return { rows, fileCount: 1, questionCount: rows.filter((r) => r.draft).length };
}

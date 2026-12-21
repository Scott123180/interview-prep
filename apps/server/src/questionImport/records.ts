import { Difficulties, type Difficulty, type ImportDraft, type ImportProblem, type Track, Tracks } from '@interview-prep/shared';

/** One question read from a file: the draft (category still raw) and the problems found. */
export interface ReadRecord {
  draft: ImportDraft;
  errors: ImportProblem[];
}

type Value = { ok: true; value: string | undefined } | { ok: false };
type List = { ok: true; value: string[] } | { ok: false };

const NOT_TEXT = 'Must be text.';
const NOT_LIST = 'Must be a list of text, or text separated by ";".';

/** `Follow-ups`, `follow_ups` and `followUps` all become `followups`. */
const keyOf = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The first present value among `keys` (normalized), so aliases work. */
function pick(raw: Map<string, unknown>, ...keys: string[]): unknown {
  return keys.map((key) => raw.get(key)).find((value) => value !== undefined);
}

function text(value: unknown): Value {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== 'string' && typeof value !== 'number') return { ok: false };
  const trimmed = String(value).trim();
  return { ok: true, value: trimmed || undefined };
}

function list(value: unknown): List {
  if (value === undefined) return { ok: true, value: [] };
  const items = typeof value === 'string' ? value.split(';') : Array.isArray(value) ? value : undefined;
  if (!items || !items.every((i) => typeof i === 'string' || typeof i === 'number')) return { ok: false };
  return { ok: true, value: items.map((i) => String(i).trim()).filter(Boolean) };
}

/** Collects field problems while reading values. */
function reader(raw: Map<string, unknown>, errors: ImportProblem[]) {
  return {
    text(field: string, ...keys: string[]): string | undefined {
      const result = text(pick(raw, ...keys));
      if (!result.ok) errors.push({ field, message: NOT_TEXT });
      return result.ok ? result.value : undefined;
    },
    list(field: string, ...keys: string[]): string[] {
      const result = list(pick(raw, ...keys));
      if (!result.ok) errors.push({ field, message: NOT_LIST });
      return result.ok ? result.value : [];
    },
  };
}

function tracksOf(values: string[], errors: ImportProblem[]): Track[] {
  const tracks = values.map((v) => v.toLowerCase());
  if (tracks.every((t): t is Track => (Tracks as readonly string[]).includes(t))) return tracks.length > 0 ? tracks : [...Tracks];
  errors.push({ field: 'tracks', message: 'Use em, ic.' });
  return [...Tracks];
}

function difficultyOf(value: string | undefined, errors: ImportProblem[]): Difficulty | undefined {
  const lower = value?.toLowerCase();
  if (lower === undefined || (Difficulties as readonly string[]).includes(lower)) return lower as Difficulty | undefined;
  errors.push({ field: 'difficulty', message: 'Use easy, medium or hard.' });
  return undefined;
}

const defined = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** A raw record (front matter, a YAML/JSON object, or a CSV row) as a question draft plus field problems. */
export function toRecord(input: Record<string, unknown>): ReadRecord {
  // Empty values never hide a value given under another spelling of the same key.
  const raw = new Map(Object.entries(input).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [keyOf(k), v]));
  const errors: ImportProblem[] = [];
  const read = reader(raw, errors);
  const draft: ImportDraft = defined({
    id: read.text('id', 'id'),
    title: read.text('title', 'title'),
    text: read.text('text', 'text', 'question') ?? '',
    category: read.text('category', 'category', 'type'),
    subcategory: read.text('subcategory', 'subcategory'),
    tracks: tracksOf(read.list('tracks', 'tracks'), errors),
    levels: read.list('levels', 'levels'),
    difficulty: difficultyOf(read.text('difficulty', 'difficulty'), errors),
    tags: read.list('tags', 'tags'),
    signals: read.list('signals', 'signals'),
    followUps: read.list('follow_ups', 'followups'),
  });
  if (!draft.text) errors.unshift({ field: 'text', message: 'Missing question text.' });
  return { draft, errors };
}

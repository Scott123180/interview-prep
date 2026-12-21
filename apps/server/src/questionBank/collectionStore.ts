import { readFile } from 'node:fs/promises';
import {
  type Collection,
  CollectionFileSchema,
  type CollectionSummary,
  NEVER_PRACTICED_ID,
  type Question,
  type UpdateCollectionRequest,
} from '@interview-prep/shared';
import { Document, isSeq, parseDocument, YAMLSeq } from 'yaml';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, notFound, validationFailed } from './errors.ts';
import { baseId, firstFree } from './ids.ts';
import { fileExists, insideLibrary, removeFile, serialized, writableLibrary, writeFileAtomic } from './libraryFs.ts';
import { practicedQuestionIds } from './practice.ts';

/** Hand-made collection files plus the computed "Never practiced" collection (FR-024 to FR-031). */
export interface CollectionStore {
  list(): Promise<CollectionSummary[]>;
  /** A new hand-made collection, empty unless `contents` gives its questions (and a description). */
  create(name: string, contents?: CollectionContents): Promise<CollectionSummary>;
  update(id: string, change: UpdateCollectionRequest): Promise<CollectionSummary>;
  remove(id: string): Promise<{ id: string }>;
  /** The membership test of a computed collection; undefined for any other id. */
  smartFilter(id: string): Promise<((question: Pick<Question, 'id'>) => boolean) | undefined>;
}

export interface CollectionContents {
  description?: string | undefined;
  questions?: string[] | undefined;
}

const NEVER_PRACTICED = { id: NEVER_PRACTICED_ID, name: 'Never practiced', description: 'Questions no practice session has used yet.', kind: 'smart' } as const;
const READ_ONLY = 'Only hand-made collections can be changed. This one is kept up to date by the app or by its file.';

const isEditable = (c: Collection) => c.kind === 'hand' && c.questions !== undefined;

function summarize(c: Collection, questionCount: number): CollectionSummary {
  const editable = isEditable(c);
  const summary: CollectionSummary = { id: c.id, name: c.name, kind: c.kind, questionCount, editable, deletable: editable && c.origin === 'library', origin: c.origin, path: c.path };
  return c.description === undefined ? summary : { ...summary, description: c.description };
}

/**
 * The collection's YAML document: its library file (comments and keys kept), or a new one for a
 * built-in copy, which names its id when the copy's file name differs from it.
 */
async function documentFor(c: Collection, fileId: string): Promise<Document> {
  if (c.origin === 'library') return parseDocument(await readFile(c.file, 'utf8'));
  const data = { ...(fileId === c.id ? {} : { id: c.id }), name: c.name, ...(c.description ? { description: c.description } : {}), kind: c.kind, questions: c.questions ?? [] };
  return new Document(data);
}

/** Apply a rename, removals and additions (known ids, once each) to the document. */
function applyChange(doc: Document, change: UpdateCollectionRequest, isKnown: (id: string) => boolean): void {
  if (change.name !== undefined) doc.set('name', change.name);
  const node = doc.get('questions', true);
  const seq = isSeq(node) ? node : new YAMLSeq();
  const current = (seq.toJSON() as unknown[]).map(String);
  const removed = new Set(change.remove ?? []);
  const added = (change.add ?? []).filter((id, i, all) => isKnown(id) && all.indexOf(id) === i && !current.includes(id));
  seq.items = seq.items.filter((_item, i) => !removed.has(current[i]!));
  for (const id of added) if (!removed.has(id)) seq.add(doc.createNode(id));
  seq.flow = seq.items.length === 0;
  doc.set('questions', seq);
}

export function createCollectionStore(content: ContentLibrary): CollectionStore {
  const count = (id: string) => {
    const result = content.listQuestions({ collection: id });
    return result.ok ? result.questions.length : 0;
  };
  const find = (id: string) => content.snapshot().collections.find((c) => c.id === id);
  const summaryOf = (id: string) => {
    const c = find(id);
    if (!c) throw new BankError('write_failed', `Saved the collection "${id}", but it did not load. See the files with problems in the Question bank.`, 500);
    return summarize(c, count(id));
  };

  async function smartFilter(id: string) {
    if (id !== NEVER_PRACTICED_ID) return undefined;
    const practiced = await practicedQuestionIds(content.roots().libraryDir);
    return (q: Pick<Question, 'id'>) => !practiced.has(q.id);
  }

  async function list(): Promise<CollectionSummary[]> {
    const files = content.snapshot().collections.map((c) => summarize(c, count(c.id))).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const never = (await smartFilter(NEVER_PRACTICED_ID))!;
    const neverCount = content.snapshot().questions.filter(never).length;
    return [...files, { ...NEVER_PRACTICED, questionCount: neverCount, editable: false, deletable: false }];
  }

  /** Validate with the load-time schema, write, reload. */
  async function write(libraryDir: string, rel: string, doc: Document): Promise<void> {
    const check = CollectionFileSchema.safeParse(doc.toJS());
    if (!check.success) throw validationFailed([{ field: 'form', message: check.error.issues[0]?.message ?? 'Invalid collection.' }]);
    await writeFileAtomic(insideLibrary(libraryDir, rel), doc.toString({ flowCollectionPadding: false, lineWidth: 0 }));
    await content.reload();
  }

  const nameTaken = (libraryDir: string) => async (id: string) =>
    find(id) !== undefined || (await fileExists(insideLibrary(libraryDir, `collections/${id}.yaml`))) || fileExists(insideLibrary(libraryDir, `collections/${id}.yml`));

  async function create(rawName: string, contents: CollectionContents = {}): Promise<CollectionSummary> {
    const name = rawName.trim();
    if (!name) throw validationFailed([{ field: 'name', message: 'Give the collection a name.' }]);
    const libraryDir = await writableLibrary(content.roots());
    const id = await firstFree(baseId(name) || 'collection', nameTaken(libraryDir));
    const description = contents.description ? { description: contents.description } : {};
    await write(libraryDir, `collections/${id}.yaml`, new Document({ name, ...description, kind: 'hand', questions: contents.questions ?? [] }));
    return summaryOf(id);
  }

  /** The collection to change, if it may be changed. */
  function editable(id: string): Collection {
    if (id === NEVER_PRACTICED_ID) throw new BankError('read_only', READ_ONLY, 409);
    const c = find(id);
    if (!c) throw notFound('collection', id);
    if (!isEditable(c)) throw new BankError('read_only', READ_ONLY, 409);
    return c;
  }

  async function update(id: string, change: UpdateCollectionRequest): Promise<CollectionSummary> {
    const c = editable(id);
    const libraryDir = await writableLibrary(content.roots());
    const fileId = c.origin === 'library' ? id : await firstFree(id, async (n) => fileExists(insideLibrary(libraryDir, `collections/${n}.yaml`)));
    const doc = await documentFor(c, fileId);
    applyChange(doc, change, (q) => content.getQuestion(q) !== undefined);
    const rel = c.origin === 'library' ? c.path : `collections/${fileId}.yaml`;
    await write(libraryDir, rel, doc);
    return summaryOf(id);
  }

  async function remove(id: string): Promise<{ id: string }> {
    const c = editable(id);
    if (c.origin !== 'library') throw new BankError('read_only', 'Built-in collections cannot be deleted.', 409);
    await writableLibrary(content.roots());
    await removeFile(c.file);
    await content.reload();
    return { id };
  }

  // One write at a time: concurrent changes to one file would otherwise overwrite each other.
  const serial = serialized();
  return {
    list,
    create: (name, contents) => serial(() => create(name, contents)),
    update: (id, change) => serial(() => update(id, change)),
    remove: (id) => serial(() => remove(id)),
    smartFilter,
  };
}

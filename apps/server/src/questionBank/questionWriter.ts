import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { type DeletedQuestion, ENTITY_ID_PATTERN, type FieldError, type Question, type QuestionDraft, type QuestionSource, type Reference } from '@interview-prep/shared';
import { type ContentLibrary, parseFrontMatter, validateQuestionSource } from '../content/index.ts';
import { BankError, notFound, validationFailed } from './errors.ts';
import { toFieldErrors } from './fieldErrors.ts';
import { baseId, firstFree } from './ids.ts';
import { fileExists, insideLibrary, removeFile, serialized, writableLibrary, writeFileAtomic } from './libraryFs.ts';
import { cleanDraft, KNOWN_KEYS, type KeptFields, keptFromQuestion, renderQuestionFile } from './questionFile.ts';

/** One question of a batch; `preferredId` is used when it is a well-formed, free id. */
export interface BatchItem {
  draft: QuestionDraft;
  preferredId?: string | undefined;
  /** Front matter keys the form does not edit, e.g. `verified` and `source_url` of a reported question (018). */
  extra?: Record<string, unknown> | undefined;
}

/** Adds, edits and deletes question files in the library folder (FR-015 to FR-022; batches for 004). */
export interface QuestionWriter {
  create(draft: QuestionDraft): Promise<Question>;
  update(id: string, draft: QuestionDraft): Promise<Question>;
  remove(id: string): Promise<DeletedQuestion>;
  /** Field errors the loader would report for this draft; writes nothing. */
  check(draft: QuestionDraft): FieldError[];
  /** Write every item or none (all validated first, written files removed on a failure), then reload once. */
  createMany(items: BatchItem[], source: QuestionSource): Promise<Question[]>;
  /** Remove these questions' library files, then reload once. */
  removeMany(ids: string[]): Promise<void>;
}

const NO_ID = 'Give the question a title (or text) with at least one letter or digit; its id is made from it.';
const PLACEHOLDER_ID = 'question';

/** Where a question is saved; `replaces` is its previous library file, removed once the new one is written. */
interface SaveTarget {
  libraryDir: string;
  rel: string;
  id: string;
  replaces?: string | undefined;
}

const folderOf = (d: QuestionDraft) => `questions/${d.category.trim()}/${d.subcategory.trim()}`;

/** The front matter of an existing question file; empty when it cannot be read. */
async function frontMatterOf(file: string): Promise<Record<string, unknown>> {
  const parsed = parseFrontMatter(await readFile(file, 'utf8').catch(() => ''));
  return parsed.ok ? parsed.data : {};
}

/** Front matter keys the app does not write itself (D-047). */
const unknownKeys = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).filter(([key]) => !(KNOWN_KEYS as readonly string[]).includes(key)));

export function createQuestionWriter(content: ContentLibrary): QuestionWriter {
  /** Render, validate exactly as the loader would, write, reload, and return the loaded question. */
  async function save(target: SaveTarget, draft: QuestionDraft, kept: KeptFields): Promise<Question> {
    const text = renderQuestionFile(target.id, draft, kept);
    const file = insideLibrary(target.libraryDir, target.rel);
    const check = validateQuestionSource(content.snapshot(), { text, file, path: target.rel, origin: 'library' });
    if (!check.question) throw validationFailed(toFieldErrors(check.issues));
    await writeFileAtomic(file, text);
    if (target.replaces !== undefined && target.replaces !== file) await removeFile(target.replaces);
    await content.reload();
    const saved = content.getQuestion(target.id);
    if (!saved) throw new BankError('write_failed', `Saved ${file}, but it did not load. See the files with problems in the Question bank.`, 500);
    return saved;
  }

  /** The draft's field errors, checked with a stand-in id so they come before any id or path is chosen. */
  function fieldErrors(libraryDir: string, draft: QuestionDraft, id: string): FieldError[] {
    const rel = `${folderOf(draft)}/${id}.md`;
    const check = validateQuestionSource(content.snapshot(), { text: renderQuestionFile(id, draft, { source: 'mine' }), file: join(libraryDir, rel), path: rel, origin: 'library' });
    return toFieldErrors(check.issues);
  }

  async function precheck(libraryDir: string, draft: QuestionDraft, id: string): Promise<void> {
    const fields = fieldErrors(libraryDir, draft, id);
    if (fields.length > 0) throw validationFailed(fields);
  }

  async function create(raw: QuestionDraft): Promise<Question> {
    const libraryDir = await writableLibrary(content.roots());
    const draft = cleanDraft(raw);
    const base = baseId(draft.title ?? '') || baseId(draft.text.split('\n')[0] ?? '');
    await precheck(libraryDir, draft, base || PLACEHOLDER_ID);
    if (!base) throw validationFailed([{ field: 'title', message: NO_ID }]);
    const folder = folderOf(draft);
    const id = await firstFree(base, async (c) => content.getQuestion(c) !== undefined || (await fileExists(join(libraryDir, folder, `${c}.md`))));
    return save({ libraryDir, rel: `${folder}/${id}.md`, id }, draft, { source: 'mine' });
  }

  /** Where an edited question goes: its own file name (library) or its id (built-in copy), never over another file. */
  async function targetPath(libraryDir: string, existing: Question, draft: QuestionDraft): Promise<string> {
    const folder = folderOf(draft);
    const own = existing.origin === 'library' ? existing.file : undefined;
    const name = own ? basename(own, '.md') : existing.id;
    const free = await firstFree(name, async (c) => {
      const file = join(libraryDir, folder, `${c}.md`);
      return file !== own && (await fileExists(file));
    });
    return `${folder}/${free}.md`;
  }

  async function update(id: string, raw: QuestionDraft): Promise<Question> {
    const existing = content.getQuestion(id);
    if (!existing) throw notFound('question', id);
    const libraryDir = await writableLibrary(content.roots());
    const previous = await frontMatterOf(existing.file);
    const cleaned = cleanDraft(raw);
    // A title the loader derived from the text stays derived while it is left unchanged.
    const derivedTitle = previous.title === undefined && cleaned.title === existing.title;
    const { title: _title, ...untitled } = cleaned;
    const draft = derivedTitle ? untitled : cleaned;
    await precheck(libraryDir, draft, id);
    const rel = await targetPath(libraryDir, existing, draft);
    const own = existing.origin === 'library' ? existing.file : undefined;
    // A copy of a built-in question keeps its coding problem (021): the form does not edit it.
    const coding = previous.coding === undefined ? {} : { coding: previous.coding };
    const extra = own ? unknownKeys(previous) : coding;
    const kept = keptFromQuestion(existing, extra);
    // References keep their keys as written (the loader drops keys it does not know); the save validates them (032 FR-010).
    if (Array.isArray(previous.references)) kept.references = previous.references as Reference[];
    return save({ libraryDir, rel, id, replaces: own }, draft, kept);
  }

  async function remove(id: string): Promise<DeletedQuestion> {
    const existing = content.getQuestion(id);
    if (!existing) throw notFound('question', id);
    if (existing.origin !== 'library') throw new BankError('read_only', 'Built-in questions cannot be deleted. Edit one to make your own copy instead.', 409);
    await writableLibrary(content.roots());
    await removeFile(existing.file);
    await content.reload();
    return { id, restored: content.getQuestion(id) ? 'built-in' : null };
  }

  const check = (draft: QuestionDraft) => fieldErrors(content.roots().libraryDir ?? content.roots().builtInDir, cleanDraft(draft), PLACEHOLDER_ID);

  /** Every item's field errors, named `items.<i>.<field>`; the batch is refused when there are any. */
  function checkBatch(libraryDir: string, drafts: QuestionDraft[]): void {
    const fields = drafts.flatMap((d, i) => fieldErrors(libraryDir, d, PLACEHOLDER_ID).map((f) => ({ ...f, field: `items.${i}.${f.field}` })));
    if (fields.length > 0) throw validationFailed(fields);
  }

  /** A free id per item: not in the index, not earlier in the batch, no file at its path. */
  async function batchIds(libraryDir: string, items: BatchItem[], drafts: QuestionDraft[]): Promise<string[]> {
    const ids: string[] = [];
    for (const [i, d] of drafts.entries()) {
      const preferred = items[i]!.preferredId;
      // baseId caps a preferred id at the usual length, so a long id from a file never makes a file name the disk refuses.
      const base = (preferred !== undefined && ENTITY_ID_PATTERN.test(preferred) ? baseId(preferred) : '') || baseId(d.title ?? '') || baseId(d.text.split('\n')[0] ?? '') || PLACEHOLDER_ID;
      const taken = async (c: string) => content.getQuestion(c) !== undefined || ids.includes(c) || (await fileExists(join(libraryDir, folderOf(d), `${c}.md`)));
      ids.push(await firstFree(base, taken));
    }
    return ids;
  }

  /** Write each file; on a failure, remove the ones already written and rethrow. */
  async function writeAll(files: { file: string; text: string }[]): Promise<void> {
    const written: string[] = [];
    try {
      for (const { file, text } of files) {
        await writeFileAtomic(file, text);
        written.push(file);
      }
    } catch (error) {
      await Promise.all(written.map((f) => removeFile(f).catch(() => undefined)));
      throw error;
    }
  }

  async function createMany(items: BatchItem[], source: QuestionSource): Promise<Question[]> {
    const libraryDir = await writableLibrary(content.roots());
    const drafts = items.map((item) => cleanDraft(item.draft));
    checkBatch(libraryDir, drafts);
    const ids = await batchIds(libraryDir, items, drafts);
    const files = drafts.map((d, i) => ({ file: insideLibrary(libraryDir, `${folderOf(d)}/${ids[i]}.md`), text: renderQuestionFile(ids[i]!, d, { source, extra: items[i]!.extra ?? {} }) }));
    await writeAll(files);
    await content.reload();
    const missing = ids.find((id, i) => content.getQuestion(id)?.file !== files[i]!.file);
    if (missing !== undefined) {
      // All or nothing: a question that did not load takes the whole batch back out.
      await Promise.all(files.map(({ file }) => removeFile(file).catch(() => undefined)));
      await content.reload();
      throw new BankError('write_failed', `The question "${missing}" did not load after it was written, so nothing was imported. See the files with problems in the Question bank.`, 500);
    }
    return ids.map((id) => content.getQuestion(id)!);
  }

  async function removeMany(ids: string[]): Promise<void> {
    await writableLibrary(content.roots());
    const files = ids.map((id) => content.getQuestion(id)).filter((q) => q?.origin === 'library').map((q) => q!.file);
    try {
      await Promise.all(files.map(removeFile));
    } finally {
      await content.reload();
    }
  }

  // One write at a time: two batches (or a batch and a single add) never pick the same free id and overwrite each other.
  const serial = serialized();
  return {
    create: (draft) => serial(() => create(draft)),
    update: (id, draft) => serial(() => update(id, draft)),
    remove: (id) => serial(() => remove(id)),
    check,
    createMany: (items, source) => serial(() => createMany(items, source)),
    removeMany: (ids) => serial(() => removeMany(ids)),
  };
}

import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { DeletedQuestion, Question, QuestionDraft } from '@interview-prep/shared';
import { type ContentLibrary, parseFrontMatter, validateQuestionSource } from '../content/index.ts';
import { BankError, notFound, validationFailed } from './errors.ts';
import { toFieldErrors } from './fieldErrors.ts';
import { baseId, firstFree } from './ids.ts';
import { fileExists, insideLibrary, removeFile, writableLibrary, writeFileAtomic } from './libraryFs.ts';
import { cleanDraft, KNOWN_KEYS, type KeptFields, keptFromQuestion, renderQuestionFile } from './questionFile.ts';

/** Adds, edits and deletes question files in the library folder (FR-015 to FR-022). */
export interface QuestionWriter {
  create(draft: QuestionDraft): Promise<Question>;
  update(id: string, draft: QuestionDraft): Promise<Question>;
  remove(id: string): Promise<DeletedQuestion>;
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

  /** Validate with a stand-in id first, so field errors come before any id or path is chosen. */
  async function precheck(libraryDir: string, draft: QuestionDraft, id: string): Promise<void> {
    const rel = `${folderOf(draft)}/${id}.md`;
    const check = validateQuestionSource(content.snapshot(), { text: renderQuestionFile(id, draft, { source: 'mine' }), file: join(libraryDir, rel), path: rel, origin: 'library' });
    const fields = toFieldErrors(check.issues);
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
    const extra = own ? unknownKeys(previous) : {};
    return save({ libraryDir, rel, id, replaces: own }, draft, keptFromQuestion(existing, extra));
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

  return { create, update, remove };
}

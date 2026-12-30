import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type AddItemRequest,
  type AiSuggestion,
  type ChangeView,
  ENTITY_ID_PATTERN,
  type InboxItem,
  type InboxView,
  isRoleKind,
  KIND_FIELDS,
  type QuestionsPreview,
  RoleInputSchema,
  type Suggestion,
} from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import { type ContentLibrary, createDebouncedWatcher, type Timers, type WatchSource } from '../content/index.ts';
import { BankError, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import type { OfferService } from '../offers/index.ts';
import type { Importer } from '../questionImport/index.ts';
import type { RoleService } from '../roles/index.ts';
import type { StoryService } from '../stories/index.ts';
import { appendChangeLine, type ApplyLine, CHANGES_FILE, readChangeLog } from './changeLog.ts';
import { checkAnswer, createExtraction, withKnownCompetencies } from './extraction.ts';
import { textOfFile, titleOfText } from './fileText.ts';
import { localDay, readItemText, renderItemFile } from './itemFile.ts';
import { applyRule, type RoleSuggestion, undoRule } from './rules.ts';
import { createItemStore, writeNewItem } from './scan.ts';
import { buildView } from './view.ts';

export interface InboxOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  roles: RoleService;
  importer: Importer;
  /** The story bank (019): story candidates become draft stories; their competencies go to extraction. */
  stories?: Pick<StoryService, 'competencies' | 'createDraft' | 'removeDraft'>;
  /** Offers (024): offer terms change the role's offer file. */
  offers?: Pick<OfferService, 'applyTerms' | 'restore'>;
  /** Clock for received times, change times and "today"; tests inject a fixed one. */
  now?: () => number;
  /** Watch `inbox/` and pick up saved files at once (D-138); tests inject a fake or none. */
  watchSource?: WatchSource;
  timers?: Timers;
}

export const INBOX_FOLDER = 'inbox';
const WATCH_DELAY_MS = 300;

const notFound = (what: string) => new BankError('not_found', what, 404);
const conflict = (code: 'not_pending' | 'no_role' | 'busy' | 'already_undone' | 'invalid_request', message: string) => new BankError(code, message, 409);

/** new: not extracted or something pending; processed: extracted, nothing pending; dismissed stays. */
export function withStatus(item: InboxItem): InboxItem {
  if (item.status === 'dismissed') return item;
  const pending = item.suggestions.some((s) => s.state === 'pending');
  return { ...item, status: item.extraction && !pending ? 'processed' : 'new' };
}

function aiFailed(error: unknown): unknown {
  if (!isAiFailure(error)) return error;
  console.warn(`Inbox extraction failed (${error.source}, ${error.kind}): ${error.detail}`);
  return new BankError('ai_failed', error.userMessage, 502);
}

/** The suggestion with the person's edits, checked like the role form (FR-018). */
function edited(s: Suggestion, edit: Record<string, unknown> | undefined): Suggestion {
  if (!edit) return s;
  const parsed = KIND_FIELDS[s.kind].safeParse({ ...s, ...edit });
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => ({ field: i.path.map(String).join('.') || 'form', message: i.message }));
    throw new BankError('validation_failed', 'Fix the highlighted fields; nothing was applied.', 422, fields);
  }
  return { ...s, ...parsed.data } as Suggestion;
}

/** The same kind and fields as one already decided: extracting again does not offer it twice. */
function sameSuggestion(decided: Suggestion, s: AiSuggestion): boolean {
  const { id: _i, state: _s, change: _c, collection: _l, quote: _q, ...fields } = decided;
  const { quote: _quote, ...other } = s;
  const a = fields as Record<string, unknown>;
  const b = other as Record<string, unknown>;
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}

const highestId = (item: InboxItem) => Math.max(0, ...item.suggestions.map((s) => Number(s.id.slice(1))));

/** The inbox (specs/010-context-inbox): items, extraction, apply and undo through the roles write path. */
export function createInbox(options: InboxOptions) {
  const { content, ai, roles, importer } = options;
  const now = options.now ?? Date.now;
  const iso = () => new Date(now()).toISOString();
  const store = createItemStore({ now });
  const extraction = createExtraction(ai);
  const queue = serialized();
  const running = new Set<string>();
  const inboxDir = () => {
    const libraryDir = content.roots().libraryDir;
    return libraryDir === undefined ? undefined : join(libraryDir, INBOX_FOLDER);
  };
  const changesFile = (dir: string) => join(dir, CHANGES_FILE);

  const watcher = options.watchSource
    ? createDebouncedWatcher({ source: options.watchSource, delayMs: WATCH_DELAY_MS, timers: options.timers, onSettled: () => void queue(() => store.scan(inboxDir())).catch((e: unknown) => console.error('Inbox pickup failed:', e)) })
    : undefined;
  let watched: string | undefined;
  /** Watch the current library's `inbox/` once it exists; follow a library change. */
  async function follow(): Promise<void> {
    const dir = inboxDir();
    const exists = dir !== undefined && (await stat(dir).then((s) => s.isDirectory(), () => false));
    const target = exists ? dir : undefined;
    if (!watcher || target === watched) return;
    watched = target;
    await watcher.watch(target ? [target] : []);
  }

  async function readLog(dir: string | undefined) {
    const file = dir === undefined ? '' : changesFile(dir);
    return readChangeLog(dir === undefined ? '' : await readFile(file, 'utf8').catch(() => ''), file);
  }

  async function viewNow(): Promise<InboxView> {
    await follow();
    const dir = inboxDir();
    const [scanned, log, list, setting] = await Promise.all([store.scan(dir), readLog(dir), roles.list(), extraction.setting()]);
    return buildView({ libraryDir: content.roots().libraryDir, folder: dir, items: scanned.items, issues: scanned.issues, log, roles: list.roles, extraction: setting });
  }

  async function load(id: string): Promise<InboxItem> {
    const dir = inboxDir();
    if (dir === undefined || !ENTITY_ID_PATTERN.test(id)) throw notFound(`There is no inbox item "${id}".`);
    const file = join(dir, `${id}.md`);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    const read = text === undefined ? undefined : readItemText(text, file, id);
    if (!read || !read.ok) {
      if (read && 'issue' in read) throw new BankError('config_invalid', `Fix ${read.issue.file} first: ${read.issue.field}: ${read.issue.message}`, 409);
      throw notFound(`There is no inbox item "${id}".`);
    }
    return read.item;
  }

  const save = (item: InboxItem) => writeFileAtomic(item.file, renderItemFile(withStatus(item)));

  function suggestionIn(item: InboxItem, sid: string): Suggestion {
    const found = item.suggestions.find((s) => s.id === sid);
    if (!found) throw notFound(`The item "${item.title}" has no suggestion "${sid}".`);
    return found;
  }

  /** Read, change and write one item inside the queue, then answer the view. */
  function changeItem(id: string, apply: (item: InboxItem) => Promise<InboxItem> | InboxItem): Promise<InboxView> {
    return queue(async () => {
      await writableLibrary(content.roots());
      await save(await apply(await load(id)));
      return viewNow();
    });
  }

  const setSuggestion = (item: InboxItem, next: Suggestion): InboxItem => ({ ...item, suggestions: item.suggestions.map((s) => (s.id === next.id ? next : s)) });

  async function add(request: AddItemRequest): Promise<InboxView> {
    return queue(async () => {
      const dir = join(await writableLibrary(content.roots()), INBOX_FOLDER);
      if (request.kind === 'paste') {
        await writeNewItem(dir, { title: titleOfText(request.text), text: request.text, source: 'paste', fileName: null }, now());
        return viewNow();
      }
      const bytes = request.base64 !== undefined ? Buffer.from(request.base64, 'base64') : new TextEncoder().encode(request.text ?? '');
      const read = await textOfFile(request.name, new Uint8Array(bytes));
      if (!read.ok) throw new BankError('validation_failed', read.message, 422, [{ field: 'file', message: read.message }]);
      await writeNewItem(dir, { title: read.title, text: read.text, source: 'drop', fileName: request.name }, now());
      return viewNow();
    });
  }

  /** One extraction call outside the queue, then the suggestions are merged in (FR-010–FR-015). */
  async function extract(id: string): Promise<InboxView> {
    if (running.has(id)) throw conflict('busy', 'This item is already being read. Wait for it to finish.');
    running.add(id);
    try {
      const item = await load(id);
      const list = await roles.list();
      const competencies = (await options.stories?.competencies()) ?? [];
      const [answer, setting] = await Promise.all([extraction.extract(item, list.roles.filter((r) => !r.archived), localDay(now()), competencies).catch((e: unknown) => { throw aiFailed(e); }), extraction.setting()]);
      const competencyIds = new Set(competencies.map((c) => c.id));
      const slugs = new Set(list.roles.map((r) => r.slug));
      return await changeItem(id, (current) => {
        const kept = current.suggestions.filter((s) => s.state !== 'pending');
        // Compare with competencies as they are kept, so a decided story candidate is not offered again.
        const fresh = answer.suggestions.map((s) => (s === null ? s : withKnownCompetencies(s, competencyIds)));
        const checked = checkAnswer({ ...answer, suggestions: fresh.filter((s) => s === null || !kept.some((k) => sameSuggestion(k, s))) }, current.text, slugs, highestId(current) + 1, competencyIds);
        const role = current.role ?? checked.role?.slug ?? null;
        const roleQuote = current.role ? current.roleQuote : (checked.role?.quote ?? null);
        // No new role once the item is about one, whether the AI matched it or the person picked it (FR-012).
        const found = current.role ? checked.suggestions.filter((s) => s.kind !== 'new-role') : checked.suggestions;
        return { ...current, role, roleQuote, suggestions: [...kept, ...found], extraction: { at: iso(), ai: setting, summary: checked.summary, dropped: checked.dropped } };
      });
    } finally {
      running.delete(id);
    }
  }

  async function setRole(id: string, slug: string | null): Promise<InboxView> {
    if (slug !== null && !(await roles.list()).roles.some((r) => r.slug === slug)) {
      throw new BankError('validation_failed', `There is no role "${slug}" in your library.`, 422, [{ field: 'role', message: 'Pick one of your roles.' }]);
    }
    return changeItem(id, (item) => ({ ...item, role: slug, roleQuote: null }));
  }

  /** A story candidate becomes a draft story file (FR-016, D-312); the line keeps its `updated` time for Undo. */
  async function applyStory(item: InboxItem, s: Extract<Suggestion, { kind: 'story-candidate' }>, base: Omit<ApplyLine, 'id' | 'role' | 'summary' | 'before' | 'after'>) {
    if (!options.stories) throw conflict('invalid_request', 'The story bank is not available.');
    const input = { title: s.title, notes: '', situation: s.situation ?? '', task: s.task ?? '', action: s.action ?? '', result: s.result ?? '', competencies: [...new Set(s.competencies)], tracks: [], roles: item.role ? [item.role] : [], metrics: [], strength: null };
    const draft = await options.stories.createDraft(input, item.id);
    return { line: { ...base, role: '', story: draft.slug, summary: `Draft story: ${draft.title}`, before: null, after: { slug: draft.slug, updated: draft.updated } }, item };
  }

  /** Offer terms change the item's role's offer (FR-017, D-401); the line keeps the earlier file for Undo. */
  async function applyOffer(item: InboxItem, s: Extract<Suggestion, { kind: 'offer' }>, base: Omit<ApplyLine, 'id' | 'role' | 'summary' | 'before' | 'after'>) {
    if (!options.offers) throw conflict('invalid_request', 'Offers are not available.');
    if (item.role === null) throw conflict('no_role', 'Create the role or pick one first.');
    const { kind: _k, quote: _q, id: _i, state: _s, change: _c, collection: _l, ...terms } = s;
    const applied = await options.offers.applyTerms(item.role, terms, item.id);
    return { line: { ...base, role: item.role, summary: applied.summary, before: applied.before, after: applied.after }, item };
  }

  /** The role change for one suggestion, through the roles write path; the change line it logs. */
  async function applyToRole(item: InboxItem, s: Suggestion, at: string): Promise<{ line: Omit<ApplyLine, 'id'>; item: InboxItem }> {
    const base = { at, item: item.id, suggestion: s.id, type: s.kind };
    if (s.kind === 'story-candidate') return applyStory(item, s, base);
    if (s.kind === 'offer') return applyOffer(item, s, base);
    if (s.kind === 'new-role') {
      const input = RoleInputSchema.parse({ company: s.company, title: s.title, track: s.track, levelName: s.levelName ?? undefined, jobDescription: s.jobDescription ? item.text.slice(0, 50_000) : undefined });
      const { role } = await roles.create(input, { via: item.title });
      return { line: { ...base, role: role.slug, summary: `Created role ${role.company} · ${role.title}`, before: null, after: { slug: role.slug } }, item: { ...item, role: role.slug, roleQuote: null } };
    }
    if (!isRoleKind(s.kind)) throw conflict('invalid_request', 'Review questions in Import; they are not applied to a role.');
    if (item.role === null) throw conflict('no_role', 'Create the role or pick one first.');
    let applied: ReturnType<typeof applyRule> | undefined;
    await roles.applyChange(item.role, (role, when) => (applied = applyRule(s as RoleSuggestion, role, when, item.title)).change);
    return { line: { ...base, role: item.role, summary: applied!.summary, before: applied!.before, after: applied!.after }, item };
  }

  function apply(id: string, sid: string, edit?: Record<string, unknown>): Promise<InboxView> {
    return changeItem(id, async (item) => {
      const current = suggestionIn(item, sid);
      if (current.state !== 'pending') throw conflict('not_pending', 'This suggestion was already applied or dismissed.');
      const s = edited(current, edit);
      const dir = inboxDir()!;
      const result = await applyToRole(item, s, iso());
      const changeId = (await readLog(dir)).nextId;
      await appendChangeLine(changesFile(dir), { id: changeId, ...result.line });
      return setSuggestion(result.item, { ...s, state: 'applied', change: changeId } as Suggestion);
    });
  }

  function setState(id: string, sid: string, from: Suggestion['state'], to: Suggestion['state']): Promise<InboxView> {
    return changeItem(id, (item) => {
      const s = suggestionIn(item, sid);
      if (s.state !== from) throw conflict('not_pending', from === 'pending' ? 'This suggestion was already applied or dismissed.' : 'This suggestion is not dismissed.');
      return setSuggestion(item, { ...s, state: to });
    });
  }

  async function itemOrNone(id: string): Promise<InboxItem | undefined> {
    return load(id).catch((error: unknown) => {
      if (error instanceof BankError && error.code === 'not_found') return undefined;
      throw error;
    });
  }

  /** Remove the draft a story candidate wrote, only while it is unchanged (D-312). */
  async function undoStory(line: ApplyLine): Promise<void> {
    const after = line.after as { slug?: string; updated?: string } | null;
    if (!options.stories || !after?.slug || !after.updated) throw conflict('invalid_request', 'This change cannot be undone here.');
    await options.stories.removeDraft(after.slug, after.updated);
  }

  /** Put the offer back as it was, only while unchanged since the apply (D-401). */
  async function undoOffer(line: ApplyLine): Promise<void> {
    const after = line.after as { slug?: string; updated?: string } | null;
    if (!options.offers || !after?.slug || !after.updated) throw conflict('invalid_request', 'This change cannot be undone here.');
    await options.offers.restore(after.slug, line.before as { text: string } | null, after.updated);
  }

  /** Revert one applied change (FR-021, D-146), log the undo and make the suggestion pending again. */
  function undo(changeId: string): Promise<InboxView> {
    return queue(async () => {
      const dir = join(await writableLibrary(content.roots()), INBOX_FOLDER);
      const log = await readLog(dir);
      const line = log.applies.find((a) => a.id === changeId);
      if (!line) throw notFound(`There is no change "${changeId}" in the inbox's change log.`);
      if (log.undone.has(changeId)) throw conflict('already_undone', 'This change was already undone.');
      const item = await itemOrNone(line.item);
      const via = item?.title ?? 'the inbox';
      if (line.type === 'story-candidate') await undoStory(line);
      else if (line.type === 'offer') await undoOffer(line);
      else await roles.applyChange(line.role, (role, at) =>
        line.type === 'new-role'
          ? { role: { ...role, archived: true }, events: [{ at, kind: 'undone', text: `Undid: ${line.summary}`, via }, ...(role.archived ? [] : [{ at, kind: 'archived' as const, via }])] }
          : undoRule(line, role, at, via),
      );
      await appendChangeLine(changesFile(dir), { id: log.nextId, at: iso(), undo: changeId });
      const s = item?.suggestions.find((x) => x.id === line.suggestion && x.change === changeId);
      // An undone new role is archived: the item is no longer about it, so its other suggestions wait for a role again.
      const unlinked = item && line.type === 'new-role' && item.role === line.role;
      if (item && (s || unlinked)) {
        const next = unlinked ? { ...item, role: null, roleQuote: null } : item;
        await save(s ? setSuggestion(next, { ...s, state: 'pending', change: null }) : next);
      }
      return viewNow();
    });
  }

  /** Applied changes, newest first, with item titles and undo times: What changed on the plan reads these (012, D-172). */
  async function changes(): Promise<ChangeView[]> {
    const dir = inboxDir();
    if (dir === undefined) return [];
    const [log, list, setting] = await Promise.all([readLog(dir), roles.list(), extraction.setting()]);
    const recent = buildView({ libraryDir: content.roots().libraryDir, folder: dir, items: [], issues: [], log, roles: list.roles, extraction: setting }).changes;
    const title = async (item: string) => (await itemOrNone(item).catch(() => undefined))?.title ?? null;
    return Promise.all(recent.map(async (c) => ({ ...c, itemTitle: await title(c.item) })));
  }

  async function questionsPreview(id: string, sid: string): Promise<QuestionsPreview> {
    const item = await load(id);
    const s = suggestionIn(item, sid);
    if (s.kind !== 'questions') throw conflict('invalid_request', 'Only a questions suggestion opens the import review.');
    const entries = s.questions.map((q) => ({ text: q.text, category: q.category ?? undefined, subcategory: q.subcategory ?? undefined, tags: q.tags }));
    return { source: item.title, preview: importer.previewRecords(item.title, entries) };
  }

  function markImported(id: string, sid: string, collection: string): Promise<InboxView> {
    return changeItem(id, (item) => {
      const s = suggestionIn(item, sid);
      if (s.kind !== 'questions' || s.state !== 'pending') throw conflict('not_pending', 'This suggestion is not waiting for an import.');
      return setSuggestion(item, { ...s, state: 'imported', collection });
    });
  }

  return {
    view: () => queue(viewNow),
    add,
    extract,
    setRole,
    apply,
    dismiss: (id: string, sid: string) => setState(id, sid, 'pending', 'dismissed'),
    restore: (id: string, sid: string) => setState(id, sid, 'dismissed', 'pending'),
    setDismissed: (id: string, dismissed: boolean) => changeItem(id, (item) => ({ ...item, status: dismissed ? 'dismissed' : 'new' })),
    undo,
    changes,
    questionsPreview,
    markImported,
    close: async () => watcher?.close(),
  };
}

export type Inbox = ReturnType<typeof createInbox>;

import { rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { type AttemptList, ENTITY_ID_PATTERN, type HistoryEntry, type HistoryList, type HistoryQuery, type SessionDeleted } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { FeedbackService } from '../feedback/index.ts';
import { PracticeError, type PracticeService } from '../practice/index.ts';
import type { RoleService } from '../roles/index.ts';
import { attemptsOf } from './attempts.ts';
import { factsOf, type SessionFact } from './facts.ts';
import { listOptions, type RecordContext, roleNamesOf, subcategoriesOf, toEntry } from './entries.ts';
import { localDay, matchesQuery, type Row } from './filter.ts';
import { searchTerms } from './fold.ts';
import { createSessionIndex, type IndexedSession, isValid, type ValidSession } from './sessionIndex.ts';
import { findSnippet } from './snippet.ts';

export interface HistoryServiceOptions {
  content: ContentLibrary;
  /** Whether a session is running, and forgetting it before a delete (D-112). */
  practice: Pick<PracticeService, 'isRunning' | 'release'>;
  /** Refusing a delete while grading, and forgetting the last failure (D-112). */
  feedback: Pick<FeedbackService, 'release'>;
  /** Role names for sessions practiced for a role (011); without it roles show by slug. */
  roles?: Pick<RoleService, 'list'>;
}

const newestFirst = (a: HistoryEntry, b: HistoryEntry) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id.localeCompare(a.id);
const issuesOf = (sessions: readonly IndexedSession[]) =>
  sessions.flatMap((s) => (s.read.ok ? [] : [s.read.issue])).sort((a, b) => a.file.localeCompare(b.file));
const notFound = (id: string) => new PracticeError('not_found', `There is no session "${id}" in your library.`, 404);

function rowOf(session: ValidSession, ctx: RecordContext): Row & { session: ValidSession } {
  const entry = toEntry(session, ctx);
  return { entry, subcategories: subcategoriesOf(session, ctx.snapshot), day: localDay(entry.startedAt), folded: session.folded, session };
}

/** The session record: list with filters and search, attempts at a question, delete (contracts/api.md). */
export function createHistoryService(options: HistoryServiceOptions) {
  const { content, practice, feedback, roles } = options;
  const index = createSessionIndex({ libraryDir: () => content.roots().libraryDir });
  async function roleNames(): Promise<Map<string, string>> {
    const list = roles ? await roles.list() : undefined;
    return roleNamesOf(list?.roles ?? []);
  }
  const context = async (): Promise<RecordContext> => ({ snapshot: content.snapshot(), running: practice.isRunning, roleNames: await roleNames() });

  async function list(query: HistoryQuery): Promise<HistoryList> {
    const all = await index.load();
    const valid = all.filter(isValid);
    const ctx = await context();
    const terms = query.q === undefined ? [] : searchTerms(query.q);
    const sessions = valid
      .map((s) => rowOf(s, ctx))
      .filter((row) => matchesQuery(row, query, terms))
      .map(({ entry, session }) => (terms.length > 0 ? { ...entry, match: findSnippet(session.text, session.folded, terms) } : entry))
      .sort(newestFirst);
    return { sessions, total: valid.length, options: listOptions(valid, ctx.snapshot, ctx.roleNames), issues: issuesOf(all), library: content.roots().libraryDir !== undefined };
  }

  async function attempts(questionId: string): Promise<AttemptList> {
    return { attempts: attemptsOf(questionId, (await index.load()).filter(isValid), await context()) };
  }

  /** Delete the session folder; refused while running or grading (FR-018, FR-019). */
  async function remove(id: string): Promise<SessionDeleted> {
    const libraryDir = content.roots().libraryDir;
    if (!ENTITY_ID_PATTERN.test(id) || libraryDir === undefined) throw notFound(id);
    const folder = join(libraryDir, 'sessions', id);
    if (!(await stat(join(folder, 'session.md')).catch(() => undefined))) throw notFound(id);
    feedback.release(id);
    practice.release(id);
    await rm(folder, { recursive: true, force: true });
    return { deleted: id };
  }

  /** Facts about every valid session, for the prep plan (012). */
  async function facts(): Promise<SessionFact[]> {
    return factsOf((await index.load()).filter(isValid), practice.isRunning);
  }

  return { list, attempts, remove, facts };
}

export type HistoryService = ReturnType<typeof createHistoryService>;

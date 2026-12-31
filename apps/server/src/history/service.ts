import { rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { type AttemptList, type CoachChatEntry, ENTITY_ID_PATTERN, type HistoryEntry, type HistoryList, type HistoryQuery, type PlanBody, type SessionDeleted } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { FeedbackService } from '../feedback/index.ts';
import { PracticeError, type PracticeService } from '../practice/index.ts';
import type { RoleService } from '../roles/index.ts';
import { attemptsOf } from './attempts.ts';
import { createChatIndex, type IndexedChat } from './chatIndex.ts';
import { toChatEntry } from './chats.ts';
import { factsOf, type SessionFact } from './facts.ts';
import { listOptions, type RecordContext, roleNamesOf, subcategoriesOf, toEntry } from './entries.ts';
import { chatsExcluded, localDay, matchesChat, matchesQuery, type Row, sessionsExcluded } from './filter.ts';
import { NO_PLAN, type PlanContext, planContextOf } from './planContext.ts';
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
  /** The current plan's view body (030, research R2); without it there are no plan weeks. */
  plan?: () => Promise<PlanBody | null>;
}

const newestFirst = (a: Pick<HistoryEntry, 'startedAt' | 'id'>, b: Pick<HistoryEntry, 'startedAt' | 'id'>) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id.localeCompare(a.id);
const issuesOf = (sessions: readonly IndexedSession[]) =>
  sessions.flatMap((s) => (s.read.ok ? [] : [s.read.issue])).sort((a, b) => a.file.localeCompare(b.file));
const notFound = (id: string) => new PracticeError('not_found', `There is no session "${id}" in your library.`, 404);

function rowOf(session: ValidSession, ctx: RecordContext): Row & { session: ValidSession } {
  const entry = toEntry(session, ctx);
  return { entry, subcategories: subcategoriesOf(session, ctx.snapshot), day: localDay(entry.startedAt), folded: session.folded, session };
}

/** The coach rows that pass the query, with a snippet when searching (030, data-model.md Filter rules). */
function chatEntries(chats: readonly IndexedChat[], query: HistoryQuery, terms: readonly string[], plan: PlanContext): CoachChatEntry[] {
  if (chatsExcluded(query)) return [];
  return chats
    .map((chat) => ({ chat, entry: toChatEntry(chat.id, chat.record, plan) }))
    .filter(({ chat, entry }) => matchesChat({ day: localDay(entry.startedAt), planWeek: entry.planWeek, folded: chat.folded }, query, terms))
    .map(({ chat, entry }) => (terms.length > 0 ? { ...entry, match: findSnippet(chat.text, chat.folded, terms) } : entry))
    .sort(newestFirst);
}

/** The session record: list with filters and search, attempts at a question, delete (contracts/api.md). */
export function createHistoryService(options: HistoryServiceOptions) {
  const { content, practice, feedback, roles } = options;
  const libraryDir = () => content.roots().libraryDir;
  const index = createSessionIndex({ libraryDir });
  const chatIndex = createChatIndex({ libraryDir });
  /** A plan that cannot be read means no plan weeks, never a failed History (contracts/api.md). */
  const planContext = async (): Promise<PlanContext> => (options.plan ? planContextOf(await options.plan().catch(() => null)) : NO_PLAN);
  async function roleNames(): Promise<Map<string, string>> {
    const list = roles ? await roles.list() : undefined;
    return roleNamesOf(list?.roles ?? []);
  }
  const context = async (): Promise<RecordContext> => ({ snapshot: content.snapshot(), running: practice.isRunning, roleNames: await roleNames() });

  /** The filtered, searched record; with `extras`, coach chats and plan weeks too (030). */
  async function listOf(asked: HistoryQuery, extras: boolean): Promise<HistoryList> {
    const [all, chats, plan, base] = await Promise.all([index.load(), extras ? chatIndex.load() : [], extras ? planContext() : NO_PLAN, context()]);
    const valid = all.filter(isValid);
    const ctx = { ...base, plan };
    // A plan filter without a plan is ignored (FR-010).
    const query = plan.span ? asked : { ...asked, plan: undefined };
    const terms = query.q === undefined ? [] : searchTerms(query.q);
    const sessions = sessionsExcluded(query) ? [] : valid
      .map((s) => rowOf(s, ctx))
      .filter((row) => matchesQuery(row, query, terms))
      .map(({ entry, session }) => (terms.length > 0 ? { ...entry, match: findSnippet(session.text, session.folded, terms) } : entry))
      .sort(newestFirst);
    return {
      sessions, total: valid.length, chats: chatEntries(chats, query, terms, plan), chatTotal: chats.length, plan: plan.span,
      options: listOptions(valid, ctx.snapshot, ctx.roleNames, chats.length > 0), issues: issuesOf(all), library: libraryDir() !== undefined,
    };
  }

  /** Sessions only, for other modules (Today, the coach's sources): no coach chats, no plan read. */
  const list = (query: HistoryQuery) => listOf(query, false);
  /** The History screen's answer (GET /api/history): sessions, coach chats and plan weeks (030). */
  const record = (query: HistoryQuery) => listOf(query, true);

  async function attempts(questionId: string): Promise<AttemptList> {
    return { attempts: attemptsOf(questionId, (await index.load()).filter(isValid), await context()) };
  }

  /** Delete the session folder; refused while running or grading (FR-018, FR-019). */
  async function remove(id: string): Promise<SessionDeleted> {
    const root = libraryDir();
    if (!ENTITY_ID_PATTERN.test(id) || root === undefined) throw notFound(id);
    const folder = join(root, 'sessions', id);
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

  return { list, record, attempts, remove, facts };
}

export type HistoryService = ReturnType<typeof createHistoryService>;

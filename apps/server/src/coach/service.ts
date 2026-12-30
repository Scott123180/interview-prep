import {
  COACH_LIMITS,
  type CoachContextRequest,
  type CoachEvent,
  type CoachFrontMatter,
  type CoachHome,
  type CoachMessage,
  type CoachSend,
  type CoachStart,
  type CoachSubject,
  type ContextSummary,
  type ConversationSummary,
  type ConversationView,
  localDay,
} from '@interview-prep/shared';
import type { AiRuntime } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { type Channel, createChannel } from '../practice/index.ts';
import type { PlanService } from '../plan/index.ts';
import { BankError, serialized } from '../questionBank/index.ts';
import { buildContext } from './context.ts';
import { conversationId, type ConversationRecord, titleOf } from './conversationFile.ts';
import { createLive, type ReplyResult } from './live.ts';
import { proposalEntry, proposalViews } from './proposals.ts';
import { createSources, sessionLabel, type SourceDeps } from './sources.ts';
import { createStore, type StoredConversation } from './store.ts';

/** Coach chat (specs/015-coach-chat): conversations as files, streamed replies, context and proposals. */

export interface CoachServiceOptions extends SourceDeps {
  content: Pick<ContentLibrary, 'snapshot' | 'roots'>;
  ai: AiRuntime;
  plans: Pick<PlanService, 'view' | 'catchUp' | 'proposalPreview' | 'applyProposal' | 'undo' | 'undoneChanges'>;
  /** Clock for message times and ids; tests inject a fixed one. */
  now?: () => number;
}

const busyError = () => new BankError('coach_busy', 'The coach is still answering. Wait for the reply or press Stop.', 409);
const notPending = () => new BankError('not_pending', 'This proposal was already applied or dismissed.', 409);
const subjectOf = (front: CoachFrontMatter): CoachSubject | null =>
  front.session ? { kind: 'session', id: front.session } : front.question ? { kind: 'question', id: front.question } : front.offer ? { kind: 'offer', id: front.offer } : null;

/** The front matter key of a subject. */
const subjectFields = (subject: CoachSubject | null): Partial<Pick<CoachFrontMatter, 'session' | 'question' | 'offer'>> =>
  subject === null ? {} : subject.kind === 'session' ? { session: subject.id } : subject.kind === 'question' ? { question: subject.id } : { offer: subject.id };

function summaryOf(stored: StoredConversation): ConversationSummary {
  if (!stored.read.ok) return { id: stored.id, file: stored.file, mode: 'ask', title: stored.id, created: '', updated: '', issue: stored.read.issue };
  const { front } = stored.read.record;
  return { id: stored.id, file: stored.file, mode: front.mode, title: front.title, created: front.created, updated: front.updated, issue: null };
}

export function createCoachService(options: CoachServiceOptions) {
  const now = options.now ?? Date.now;
  const iso = () => new Date(now()).toISOString();
  const job = options.ai.forJob('coach');
  const store = createStore(options.content);
  const sources = createSources(options);
  const live = createLive({ job, prompts: options.ai.prompts });
  const queue = serialized();

  async function view(id: string): Promise<ConversationView> {
    const { file, record } = await store.read(id);
    const { front, messages } = record;
    const [subject, proposals] = await Promise.all([sources.subject(subjectOf(front)), proposalViews(front.proposals, options.plans)]);
    const state = live.peek(id);
    const busy = state?.busy ?? false;
    return {
      id, file, mode: front.mode, title: front.title, created: front.created, updated: front.updated, issue: null, sources: front.sources, ai: front.ai,
      subject: subject ? { kind: subject.kind, id: subject.id, label: subject.label, missing: 'missing' in subject } : null,
      messages, proposals, busy, failure: busy ? null : (state?.failure ?? null), canRetry: !busy && messages.at(-1)?.who === 'you',
    };
  }

  async function home(): Promise<CoachHome> {
    const library = store.folder() !== undefined;
    const [coach, conversations, roles, sessions, plan, offers] = await Promise.all([
      job.setting(), store.list(), library ? sources.activeRoles() : [], library ? sources.recentSessions() : [], library ? options.plans.view() : undefined, library ? sources.openOffers() : [],
    ]);
    const list = conversations.map(summaryOf).sort((a, b) => b.updated.localeCompare(a.updated));
    return { library, coach, hasPlan: plan?.plan != null, conversations: list, roles, sessions: sessions.slice(0, 20).map((e) => ({ id: e.id, label: sessionLabel(e), role: e.role?.id ?? null })), offers };
  }

  async function contextText(record: Pick<ConversationRecord, 'front'>): Promise<ReturnType<typeof buildContext>> {
    return buildContext(await sources.gather(record.front.mode, record.front.sources, subjectOf(record.front)));
  }

  /** POST /api/coach/context: what the next message would send (FR-009). */
  async function context(request: CoachContextRequest): Promise<ContextSummary> {
    const front = { mode: request.mode, sources: request.sources, ...subjectFields(request.subject) } as CoachFrontMatter;
    const [built, ai] = await Promise.all([contextText({ front }), job.setting()]);
    const state = request.conversation ? live.peek(request.conversation) : undefined;
    const unchanged = state?.conversation !== undefined && built.text !== '' && state.sent === built.text;
    return { parts: built.parts, line: built.line, chars: built.text.length, unchanged, text: built.text, ai };
  }

  /** Save `message` as yours (or take your last one for a retry), then answer it on a stream. */
  async function begin(id: string, change: (record: ConversationRecord) => ConversationRecord | null): Promise<AsyncIterable<CoachEvent>> {
    const { record, message } = await queue(async () => {
      const current = await store.read(id).catch(() => null);
      const state = live.state(id);
      if (state.busy) throw busyError();
      const next = change(current?.record ?? (null as unknown as ConversationRecord));
      if (!next) throw new BankError('nothing_to_retry', 'There is no message of yours waiting for a reply.', 409);
      await store.write(id, next);
      state.busy = true;
      state.stop = false;
      return { record: next, message: next.messages.at(-1)!.text };
    });
    const channel = createChannel<CoachEvent>();
    void runTurn(id, record, message, channel);
    return channel;
  }

  async function runTurn(id: string, record: ConversationRecord, message: string, channel: Channel<CoachEvent>): Promise<void> {
    const state = live.state(id);
    try {
      channel.push({ type: 'conversation', conversation: await view(id) });
      const built = await contextText(record);
      const result = await live.reply(id, { mode: record.front.mode, history: record.messages.slice(0, -1), context: built.text, message, onText: (text) => channel.push({ type: 'text', text }) });
      await queue(() => saveReply(id, result));
      state.busy = false;
      const conversation = await view(id);
      channel.push(result.kind === 'failed' ? { type: 'failed', failure: result.failure, conversation } : { type: 'done', conversation });
    } catch (error) {
      console.error('A coach turn failed', error);
      state.failure = { kind: 'crashed', message: `The coach could not answer: ${error instanceof Error ? error.message : String(error)}` };
      // The provider may hold a reply the file lacks: start over so Try again replays the saved transcript.
      await live.reset(id);
      // Not busy before the view is read, so it carries the failure and Try again.
      state.busy = false;
      const conversation = await view(id).catch(() => null);
      // A failed event needs a conversation; without one the stream just ends and the screen reloads it.
      if (conversation) channel.push({ type: 'failed', failure: state.failure, conversation });
    } finally {
      state.busy = false;
      channel.close();
    }
  }

  /** Append the coach's reply (and its proposal) to the file as it is now. */
  async function saveReply(id: string, result: ReplyResult): Promise<void> {
    if (result.kind === 'failed' || (result.kind === 'stopped' && result.text === '')) return;
    const { record } = await store.read(id);
    const reply: CoachMessage = { who: 'coach', at: iso(), text: result.text, stopped: result.kind === 'stopped' };
    const index = record.messages.length;
    const proposals = result.kind === 'done' && result.block ? [...record.front.proposals, proposalEntry(result.block, index, record.front.proposals)] : record.front.proposals;
    await store.write(id, { front: { ...record.front, updated: reply.at, proposals }, messages: [...record.messages, reply] });
  }

  const yours = (text: string): CoachMessage => ({ who: 'you', at: iso(), text, stopped: false });

  /** POST /api/coach/conversations: a new conversation file with your first message (FR-021). */
  async function start(request: CoachStart): Promise<{ id: string; events: AsyncIterable<CoachEvent> }> {
    const subject = await checkSubject(request);
    const [ai, taken] = await Promise.all([job.setting(), store.taken()]);
    const at = iso();
    const id = conversationId(localDay(new Date(now())), request.mode, request.message, taken);
    const front: CoachFrontMatter = {
      mode: request.mode, title: titleOf(request.message), created: at, updated: at, sources: request.sources, ai, proposals: [], ...subjectFields(subject),
    };
    return { id, events: await begin(id, () => ({ front, messages: [yours(request.message)] })) };
  }

  /** Offers and negotiation may be about one offer, which must exist (024). */
  async function checkOffer(request: CoachStart): Promise<CoachSubject | null> {
    if (request.subject === null) return null;
    if (request.subject.kind !== 'offer') throw new BankError('validation_failed', 'Pick an offer, or none to talk about all of them.', 422, [{ field: 'subject', message: 'Pick an offer.' }]);
    const found = await sources.subject(request.subject);
    if (!found || 'missing' in found) throw new BankError('not_found', `There is no offer for the role "${request.subject.id}".`, 404);
    return request.subject;
  }

  /** Debrief needs a session and prep a question; both must exist. Offers may name an offer; other modes have no subject. */
  async function checkSubject(request: CoachStart): Promise<CoachSubject | null> {
    if (request.mode === 'offers') return checkOffer(request);
    const want = request.mode === 'debrief' ? 'session' : request.mode === 'prep' ? 'question' : null;
    if (want === null) return null;
    if (request.subject?.kind !== want) {
      const message = want === 'session' ? 'Pick the session to debrief.' : 'Open a question and choose Prep with coach.';
      throw new BankError('validation_failed', message, 422, [{ field: 'subject', message }]);
    }
    const found = await sources.subject(request.subject);
    if (!found || 'missing' in found) throw new BankError('not_found', want === 'session' ? `There is no session "${request.subject.id}".` : `There is no question "${request.subject.id}".`, 404);
    return request.subject;
  }

  /** POST …/messages: your next message, with the sources as they are now (FR-012). */
  function send(id: string, request: CoachSend): Promise<AsyncIterable<CoachEvent>> {
    return begin(id, (record) => {
      if (!record) throw new BankError('not_found', `There is no conversation "${id}".`, 404);
      const message = yours(request.message);
      return { front: { ...record.front, sources: request.sources, updated: message.at }, messages: [...record.messages, message] };
    });
  }

  /** POST …/retry: your last message again, on a new conversation (FR-028). */
  function retry(id: string): Promise<AsyncIterable<CoachEvent>> {
    return begin(id, (record) => {
      if (!record) throw new BankError('not_found', `There is no conversation "${id}".`, 404);
      return record.messages.at(-1)?.who === 'you' ? record : null;
    });
  }

  async function remove(id: string): Promise<{ deleted: string }> {
    return queue(async () => {
      if (live.peek(id)?.busy) throw busyError();
      await store.remove(id);
      await live.forget(id);
      return { deleted: id };
    });
  }

  /** Change one proposal's entry in the file, in the queue. */
  async function updateProposal(id: string, pid: string, change: (p: CoachFrontMatter['proposals'][number]) => Promise<CoachFrontMatter['proposals'][number]>): Promise<ConversationView> {
    await queue(async () => {
      const { record } = await store.read(id);
      const entry = record.front.proposals.find((p) => p.id === pid);
      if (!entry) throw new BankError('not_found', `There is no proposal "${pid}" in this conversation.`, 404);
      const next = await change(entry);
      await store.write(id, { ...record, front: { ...record.front, proposals: record.front.proposals.map((p) => (p.id === pid ? next : p)) } });
    });
    return view(id);
  }

  /** Apply a pending proposal previewed on `basis` through the plan's one Apply path (D-228). */
  function apply(id: string, pid: string, basis: string): Promise<ConversationView> {
    return updateProposal(id, pid, async (p) => {
      if (p.state !== 'pending') throw notPending();
      const { changeId } = await options.plans.applyProposal({ summary: p.summary, changes: p.changes, basis });
      return { ...p, state: 'applied', change: changeId, at: iso() };
    });
  }

  function dismiss(id: string, pid: string): Promise<ConversationView> {
    return updateProposal(id, pid, async (p) => {
      if (p.state !== 'pending') throw notPending();
      return { ...p, state: 'dismissed', at: iso() };
    });
  }

  /** Undo an applied proposal's plan change (012's undo; its refusals pass through). */
  async function undo(id: string, pid: string): Promise<ConversationView> {
    const { record } = await store.read(id);
    const entry = record.front.proposals.find((p) => p.id === pid);
    if (!entry?.change || entry.state !== 'applied') throw new BankError('not_pending', 'Only an applied proposal can be undone.', 409);
    await options.plans.undo(entry.change);
    return view(id);
  }

  /** The newest check-in's creation time, for Today's weekly nudge (D-232). */
  async function lastCheckIn(): Promise<string | null> {
    const created = (await store.list()).flatMap((c) => (c.read.ok && c.read.record.front.mode === 'check-in' ? [c.read.record.front.created] : []));
    return created.sort().at(-1) ?? null;
  }

  return { home, context, start, send, retry, stop: (id: string) => ({ stopped: live.stop(id) }), get: view, remove, apply, dismiss, undo, lastCheckIn };
}

export type CoachService = ReturnType<typeof createCoachService>;
export const CHECK_IN_DAYS = COACH_LIMITS.checkInDays;

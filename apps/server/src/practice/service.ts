import { LATER_TYPES, type Level, type RecordingView, type Persona, type PracticeSetup, type Question, type SessionView, type TurnEvent } from '@interview-prep/shared';
import type { RoleService } from '../roles/index.ts';
import type { AiRuntime } from '../ai/index.ts';
import type { SttRuntime } from '../stt/index.ts';
import { randomUUID } from 'node:crypto';
import type { ContentLibrary } from '../content/index.ts';
import { practicedQuestionIds } from '../questionBank/index.ts';
import { invalidSetup, PracticeError, sessionNotFound } from './errors.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';
import { createLiveSession, type LiveSession } from './liveSession.ts';
import { type RoleContext, resolveRole } from './roleContext.ts';
import { planQuestions } from './selection.ts';
import { fileView } from './sessionView.ts';
import { createSessionStore, type StoredSession } from './store.ts';

export interface PracticeServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  /** 003's computed collections ("Never practiced"). */
  smartFilter(id: string): Promise<((question: Pick<Question, 'id'>) => boolean) | undefined>;
  now?: () => number;
  random?: () => number;
  /** Roles for "Practice for" (011): read a role, and record a practiced session on its timeline. */
  roles?: Pick<RoleService, 'get' | 'recordPractice'>;
  /** Speech to text for voice answers (016). */
  stt?: Pick<SttRuntime, 'transcribe' | 'keepAudio' | 'fillers'> | undefined;
}

interface Resolved {
  typeName: string;
  level: Level;
  persona: Persona;
}

/** Check the setup against the content (FR-002 to FR-007); a refusal names the field. */
function resolveSetup(content: ContentLibrary, setup: PracticeSetup): Resolved {
  const category = content.snapshot().taxonomy.categories.find((c) => c.id === setup.type);
  if (!category) throw invalidSetup('type', `There is no interview type "${setup.type}".`);
  const later = LATER_TYPES[setup.type];
  if (later) throw invalidSetup('type', `${category.name} rounds arrive in ${later}.`);
  const { em, ic } = content.scale().tracks;
  const level = [...em.levels, ...ic.levels].find((l) => l.id === setup.level);
  if (!level) throw invalidSetup('level', `There is no level "${setup.level}" on the scale.`);
  const persona = content.snapshot().personas.find((p) => p.id === setup.persona && p.kind === 'interviewer');
  if (!persona) throw invalidSetup('persona', `There is no interviewer persona "${setup.persona}".`);
  // A persona built from research belongs to one role (018, D-291).
  if (persona.role !== undefined && persona.role !== setup.role?.slug) throw invalidSetup('persona', `${persona.name} is from research and only for practice for its role.`);
  if (setup.feedback === 'after-each') throw invalidSetup('feedback', 'Feedback after each answer arrives in a later feature.');
  return { typeName: category.name, level, persona };
}

/** Practice sessions: create, run, pause, end, read back (contracts/api.md). */
export function createPracticeService(options: PracticeServiceOptions) {
  const { content, ai } = options;
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const store = createSessionStore(content);
  const prompts = createInterviewerPrompts(ai.prompts);
  const sessions = new Map<string, LiveSession>();
  const interviewer = ai.forJob('interviewer');

  /** After a role session ends with an answer, its role's timeline says so (FR-021, D-155); never fails the session. */
  async function recordPractice(view: SessionView): Promise<void> {
    const role = view.setup.role;
    if (!role || !options.roles || !view.transcript.some((e) => e.kind === 'answer')) return;
    await options.roles.recordPractice(role.slug, { session: view.id, mock: view.labels.type, round: role.round }).catch((error: unknown) => console.error('Recording the practice on the role timeline failed', error));
  }

  async function create(setup: PracticeSetup): Promise<SessionView> {
    const resolved = resolveSetup(content, setup);
    const role: RoleContext | undefined = setup.role ? await resolveRole(options.roles, setup.role) : undefined;
    const practiced = () => practicedQuestionIds(content.roots().libraryDir);
    const questions = await planQuestions(setup, { content, smartFilter: options.smartFilter, practiced, random, themes: role?.themes ?? [] });
    const system = await prompts.system({
      personaName: resolved.persona.name,
      personaDescription: resolved.persona.description,
      pushback: setup.pushback,
      typeId: setup.type,
      typeName: resolved.typeName,
      levelName: resolved.level.name,
      levelSummary: resolved.level.summary,
      questionCount: questions.length,
      role,
    });
    const aiUsed = await interviewer.setting();
    const startedAt = now();
    const { id, file } = await store.allocate(new Date(startedAt), setup.type, setup.persona);
    const labels = { type: resolved.typeName, level: resolved.level.name, persona: resolved.persona.name, ...(role ? { role: role.company } : {}) };
    const session = createLiveSession({ id, file, setup, labels, ai: aiUsed, questions, system, startedAt }, { interviewer, prompts, store, now, onEnded: recordPractice, voice: options.stt });
    sessions.set(id, session);
    await session.persist();
    return session.view();
  }

  async function stored(id: string): Promise<StoredSession & { ok: true }> {
    const read = await store.read(id);
    if (read.ok) return read;
    if ('missing' in read) throw sessionNotFound(id);
    throw new PracticeError('validation_failed', `${read.issue.file}: ${read.issue.field}: ${read.issue.message}`, 422, read.issue.field);
  }

  /** The running session; 404 when there is no such session, 409 when it only exists as a file. */
  async function live(id: string): Promise<LiveSession> {
    const session = sessions.get(id);
    if (session) return session;
    await stored(id);
    throw new PracticeError('session_ended', 'This session is not running (the app restarted or it ended). Its transcript is saved.', 409);
  }

  /** The role's company for a session read back from its file; the slug when the role is gone. */
  async function withRoleLabel(view: SessionView): Promise<SessionView> {
    const slug = view.setup.role?.slug;
    if (!slug) return view;
    const company = await options.roles?.get(slug).then((d) => d.role.company, () => undefined);
    return { ...view, labels: { ...view.labels, role: company ?? slug } };
  }

  async function get(id: string): Promise<SessionView> {
    const session = sessions.get(id);
    return session ? session.view() : withRoleLabel(fileView(await stored(id), content));
  }

  async function saveScratchpad(id: string, text: string): Promise<string> {
    const session = sessions.get(id);
    if (session) return session.saveScratchpad(text);
    await stored(id);
    await store.writeScratchpad(id, text);
    return new Date(now()).toISOString();
  }

  /** Transcribe a voice answer and hold it for the session's next answer (D-249). */
  async function recordAnswer(id: string, bytes: Uint8Array, mime: string): Promise<RecordingView> {
    const session = await live(id);
    if (!options.stt) throw new PracticeError('stt_failed', 'Speech to text is not configured in this app.', 503);
    session.checkCanRecord();
    const transcript = await options.stt.transcribe(bytes);
    return session.holdRecording({ id: randomUUID(), bytes, mime, transcript });
  }

  const isRunning = (id: string) => sessions.get(id)?.view().status === 'active';

  /** Before the session's folder is deleted: refuse while it runs, forget it once ended (D-112). */
  function release(id: string): void {
    if (isRunning(id)) throw new PracticeError('session_active', 'This interview is still running. End it before deleting it.', 409);
    sessions.delete(id);
  }

  return {
    create,
    get,
    isRunning,
    release,
    saveScratchpad,
    recordAnswer,
    turn: async (id: string, answer?: string, recording?: string): Promise<AsyncIterable<TurnEvent>> => (await live(id)).startTurn(answer, recording),
    pause: async (id: string) => (await live(id)).pause(),
    resume: async (id: string) => (await live(id)).resume(),
    end: async (id: string) => (sessions.has(id) ? sessions.get(id)!.end() : get(id)),
  };
}

export type PracticeService = ReturnType<typeof createPracticeService>;

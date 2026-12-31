import { allowsLiveFeedback, allowsSmallTalk, LIVE_FEEDBACK_REFUSED, isInterviewAnswer, SMALL_TALK_UNAVAILABLE, type CodeSaveRequest, type CodingConfig, DEFAULT_CODING_CONFIG, type CodingProblem, type DesignSaveRequest, isCodingType, isDesignType, type RunRequest, LATER_TYPES, type Level, localDay, type RecordingView, type Persona, type PracticeSetup, type Question, type SessionView, type TurnEvent, type AnswerNote, type CoachHint, type CoachHintRequest, type Story, isInterviewFrontMatter } from '@interview-prep/shared';
import type { RoleService } from '../roles/index.ts';
import type { StoryService } from '../stories/index.ts';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { SttRuntime } from '../stt/index.ts';
import { randomUUID } from 'node:crypto';
import type { ContentLibrary } from '../content/index.ts';
import { practicedQuestionIds } from '../questionBank/index.ts';
import { type CodeRunner, readCodingProblem } from '../coding/index.ts';
import { createCoachHints, type HintStory } from './coachHints.ts';
import { createCodingPrompts } from './codingPrompts.ts';
import { type CodingRound, createCodingRound } from './codingRound.ts';
import { createDesignState } from './design.ts';
import { createDesignRound, type DesignRound } from './designRound.ts';
import { createDesignPrompts } from './designPrompts.ts';
import { invalidSetup, PracticeError, sessionNotFound } from './errors.ts';
import { createInterviewerPrompts, type StoryContext } from './interviewerPrompts.ts';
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
  /** The story bank (019): the rehearsed story, and its last rehearsed day when the session ends. */
  stories?: Pick<StoryService, 'story' | 'competencies' | 'markRehearsed' | 'list'>;
  /** Speech to text for voice answers (016). */
  stt?: Pick<SttRuntime, 'transcribe' | 'keepAudio' | 'fillers'> | undefined;
  /** The local test runner and its settings for coding rounds (021). */
  coding?: { runner: CodeRunner; config?: CodingConfig } | undefined;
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
  if (setup.feedback !== 'end' && !allowsLiveFeedback(setup.type)) throw invalidSetup('feedback', LIVE_FEEDBACK_REFUSED);
  if (setup.smallTalk && !allowsSmallTalk(setup.type)) throw invalidSetup('smallTalk', SMALL_TALK_UNAVAILABLE);
  return { typeName: category.name, level, persona };
}

/** Practice sessions: create, run, pause, end, read back (contracts/api.md). */
export function createPracticeService(options: PracticeServiceOptions) {
  const { content, ai } = options;
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const store = createSessionStore(content);
  const prompts = createInterviewerPrompts(ai.prompts);
  const designPrompts = createDesignPrompts(ai.prompts, prompts);
  const codingPrompts = createCodingPrompts(ai.prompts, prompts);
  const codingConfig = options.coding?.config ?? DEFAULT_CODING_CONFIG;
  const sessions = new Map<string, LiveSession>();
  /** The round of each running round session (020 design, 021 coding). */
  const rounds = new Map<string, DesignRound | CodingRound>();
  const interviewer = ai.forJob('interviewer');
  const coach = ai.forJob('coach');
  const coachHints = createCoachHints({ coach, prompts: ai.prompts });
  /** Sessions with a coach hint on its way: one at a time per session (029, FR-016). */
  const hinting = new Set<string>();

  /** After a role session ends with an answer, its role's timeline says so (FR-021, D-155); never fails the session. */
  async function recordPractice(view: SessionView): Promise<void> {
    const role = view.setup.role;
    if (!role || !options.roles || !view.transcript.some(isInterviewAnswer)) return;
    await options.roles.recordPractice(role.slug, { session: view.id, mock: view.labels.type, round: role.round }).catch((error: unknown) => console.error('Recording the practice on the role timeline failed', error));
  }

  /** After a rehearsal ends with an answer, the story's last rehearsed day is that day (FR-022); never fails the session. */
  async function recordRehearsal(view: SessionView): Promise<void> {
    const story = view.setup.story;
    if (!story || !options.stories || !view.transcript.some(isInterviewAnswer)) return;
    const day = localDay(new Date(view.endedAt ? Date.parse(view.endedAt) : now()));
    await options.stories.markRehearsed(story.slug, day).catch((error: unknown) => console.error('Recording the rehearsal on the story failed', error));
  }

  const onEnded = async (view: SessionView) => {
    await Promise.all([recordPractice(view), recordRehearsal(view)]);
  };

  /** The rehearsed story's title and competency names; 422 when the story is gone. */
  async function resolveStory(choice: PracticeSetup['story']): Promise<(StoryContext & { slug: string }) | undefined> {
    if (!choice) return undefined;
    const story = await options.stories?.story(choice.slug);
    if (!story) throw invalidSetup('story', `There is no story "${choice.slug}" in your story bank.`);
    const names = new Map((await options.stories!.competencies()).map((c) => [c.id, c.name]));
    return { slug: story.slug, title: story.title, competencies: story.competencies.map((id) => names.get(id) ?? id) };
  }

  /** The interviewer's system prompt: the system design variant for design rounds (020). */
  function systemPrompt(setup: PracticeSetup, resolved: Resolved, questionCount: number, role: RoleContext | undefined, story: StoryContext | undefined): Promise<string> {
    if (isDesignType(setup.type) || isCodingType(setup.type)) {
      const { persona, level } = resolved;
      const setting = { personaName: persona.name, personaDescription: persona.description, pushback: setup.pushback, levelName: level.name, levelSummary: level.summary, length: setup.length, role };
      return isDesignType(setup.type) ? designPrompts.system(setting) : codingPrompts.system(setting);
    }
    return prompts.system({
      personaName: resolved.persona.name,
      personaDescription: resolved.persona.description,
      pushback: setup.pushback,
      typeId: setup.type,
      typeName: resolved.typeName,
      levelName: resolved.level.name,
      levelSummary: resolved.level.summary,
      questionCount,
      role,
      story,
      ...(setup.smallTalk ? { smallTalk: { style: resolved.persona.smallTalk } } : {}),
    });
  }

  /** Everything a session needs before it exists (FR-002 to FR-008); refusals name the field. Shared by check and create (023 R4). */
  async function prepare(setup: PracticeSetup) {
    const resolved = resolveSetup(content, setup);
    const role: RoleContext | undefined = setup.role ? await resolveRole(options.roles, setup.role) : undefined;
    const story = await resolveStory(setup.story);
    const practiced = () => practicedQuestionIds(content.roots().libraryDir);
    const design = isDesignType(setup.type);
    const coding = isCodingType(setup.type);
    // A system design or coding round has exactly one question (020 FR-002, 021 FR-001).
    const planned: PracticeSetup = design || coding ? { ...setup, length: { kind: 'questions', count: 1 } } : setup;
    const questions = await planQuestions(planned, { content, smartFilter: options.smartFilter, practiced, random, themes: role?.themes ?? [] });
    const problem = coding ? await codingProblem(questions[0]!) : undefined;
    return { resolved, role, story, design, questions, problem };
  }

  async function create(setup: PracticeSetup): Promise<SessionView> {
    const { resolved, role, story, design, questions, problem } = await prepare(setup);
    const system = await systemPrompt(setup, resolved, questions.length, role, story);
    const aiUsed = await interviewer.setting();
    const startedAt = now();
    const { id, file } = await store.allocate(new Date(startedAt), setup.type, setup.persona);
    const labels = { type: resolved.typeName, level: resolved.level.name, persona: resolved.persona.name, ...(role ? { role: role.company } : {}), ...(story ? { story: story.title } : {}) };
    const round = design
      ? createDesignRound({ id, length: setup.length, state: createDesignState({ length: setup.length }), prompts: designPrompts, store, now })
      : problem
        ? createCodingRound({ id, length: setup.length, question: questions[0]!, problem, prompts: codingPrompts, store, runner: runner(), coach, silenceMs: codingConfig.silence_nudge_seconds * 1000, now })
        : undefined;
    const session = createLiveSession({ id, file, setup, labels, ai: aiUsed, questions, system, startedAt }, { interviewer, prompts, store, now, onEnded, voice: options.stt, round: round?.round });
    sessions.set(id, session);
    if (round) rounds.set(id, round);
    await session.persist();
    return session.view();
  }

  /** The question's full coding problem from its file (hidden tests included; D-351); 422 when it has none. */
  async function codingProblem(question: Question): Promise<CodingProblem> {
    const problem = await readCodingProblem(question.file);
    if (!problem) throw invalidSetup('source', `"${question.title}" has no tests yet, so it cannot be a coding round.`);
    return problem;
  }

  function runner(): CodeRunner {
    if (!options.coding) throw new PracticeError('not_coding', 'Coding rounds are not set up in this app.', 503);
    return options.coding.runner;
  }

  /** The running coding round of a session; 409 for other sessions. */
  async function codingRound(id: string): Promise<{ session: LiveSession; round: CodingRound }> {
    const session = await live(id);
    const round = rounds.get(id);
    if (round?.kind !== 'coding') throw new PracticeError('not_coding', 'This is not a coding session.', 409);
    return { session, round };
  }

  async function stored(id: string): Promise<StoredSession & { ok: true }> {
    const read = await store.read(id);
    // A solo coding attempt (036) is a session file but not an interview: it opens on its own screen.
    if (read.ok && !isInterviewFrontMatter(read.record.frontMatter)) throw new PracticeError('not_interview', 'This is a solo coding attempt, not an interview. Open it from History.', 409);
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

  /** The role's company and the story's title for a session read back from its file; the slugs when they are gone. */
  async function withRoleLabel(view: SessionView): Promise<SessionView> {
    const slug = view.setup.role?.slug;
    const storySlug = view.setup.story?.slug;
    if (!slug && !storySlug) return view;
    const company = slug ? await options.roles?.get(slug).then((d) => d.role.company, () => undefined) : undefined;
    const title = storySlug ? (await options.stories?.story(storySlug).catch(() => undefined))?.title : undefined;
    return { ...view, labels: { ...view.labels, ...(slug ? { role: company ?? slug } : {}), ...(storySlug ? { story: title ?? storySlug } : {}) } };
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

  /** The stories a hint may suggest: finished ones, or only the rehearsed story (029, FR-013). */
  async function hintStories(setup: PracticeSetup): Promise<{ stories: HintStory[]; rehearsal: boolean }> {
    if (!options.stories) return { stories: [], rehearsal: false };
    const names = new Map((await options.stories.competencies()).map((c) => [c.id, c.name]));
    const toHint = (s: Story): HintStory => ({ slug: s.slug, title: s.title, competencies: s.competencies.map((id) => names.get(id) ?? id), result: s.result, lastRehearsed: s.lastRehearsed });
    if (!setup.story) return { stories: (await options.stories.list()).filter((s) => !s.draft).map(toHint), rehearsal: false };
    const story = await options.stories.story(setup.story.slug);
    return { stories: story ? [toHint(story)] : [], rehearsal: true };
  }

  /** A coach hint for the question waiting for an answer (029, FR-013 to FR-019); a failed request records nothing. */
  async function coachHint(id: string, request: CoachHintRequest): Promise<{ hint: CoachHint | null; session: SessionView }> {
    const session = await live(id);
    const view = session.view();
    if (request.auto && view.setup.feedback !== 'hints') throw invalidSetup('feedback', 'Hints are offered by themselves only with live coach hints.');
    if (hinting.has(id)) throw new PracticeError('busy', 'A hint is on its way.', 409);
    const context = session.hintContext();
    // One automatic hint per question, even across reloads (FR-019).
    if (request.auto && context.hints.some((h) => h.auto)) return { hint: null, session: view };
    hinting.add(id);
    try {
      const { stories, rehearsal } = await hintStories(view.setup);
      const hint = await coachHints.give({ typeName: view.labels.type, levelName: view.labels.level, context, stories, draft: request.draft, rehearsal, auto: request.auto === true });
      return { hint, session: await session.addHint(hint) };
    } catch (error) {
      if (isAiFailure(error)) throw new PracticeError('ai_failed', `The coach could not give a hint: ${error.userMessage}`, 502);
      throw error;
    } finally {
      hinting.delete(id);
    }
  }

  /** Save a note on an answer (029); the session must still be in memory (it may have ended meanwhile). */
  async function saveAnswerNote(id: string, note: AnswerNote): Promise<SessionView> {
    const session = sessions.get(id);
    if (!session) throw new PracticeError('session_ended', 'This session is not running (the app restarted or it ended). Its transcript is saved.', 409);
    return session.addNote(note);
  }

  const isRunning = (id: string) => sessions.get(id)?.view().status === 'active';

  /** Before the session's folder is deleted: refuse while it runs, forget it once ended (D-112). */
  function release(id: string): void {
    if (isRunning(id)) throw new PracticeError('session_active', 'This interview is still running. End it before deleting it.', 409);
    sessions.delete(id);
    rounds.delete(id);
  }

  return {
    create,
    /** Refuse a setup exactly as create would, without starting anything (023 R4). */
    check: async (setup: PracticeSetup): Promise<void> => void (await prepare(setup)),
    get,
    isRunning,
    release,
    saveScratchpad,
    recordAnswer,
    coachHint,
    saveAnswerNote,
    turn: async (id: string, answer?: string, recording?: string, startMs?: number): Promise<AsyncIterable<TurnEvent>> => (await live(id)).startTurn(answer, recording, startMs),
    pause: async (id: string) => (await live(id)).pause(),
    /** Save a design round's scene and/or notes (020); only while it runs. */
    saveDesign: async (id: string, request: DesignSaveRequest) => {
      const session = await live(id);
      const round = rounds.get(id);
      if (round?.kind !== 'design') throw new PracticeError('not_design', 'This is not a system design session.', 409);
      return session.update(() => round.save(request));
    },
    setPhase: async (id: string, phase: string) => (await live(id)).setPhase(phase),
    /** Autosave a coding round's code (021 FR-006). */
    saveCode: async (id: string, request: CodeSaveRequest) => {
      const { session, round } = await codingRound(id);
      return session.update(() => round.saveCode(request));
    },
    /** Run or Submit the code against the tests (021 FR-008, FR-012). */
    run: async (id: string, request: RunRequest) => {
      const { session, round } = await codingRound(id);
      const result = await session.update((elapsedMs) => round.run(request, elapsedMs));
      return { result, session: session.view() };
    },
    /** Reveal the next hint (021 FR-013). */
    hint: async (id: string) => {
      const { session, round } = await codingRound(id);
      const shown = await session.update((elapsedMs) => round.hint(elapsedMs));
      return { ...shown, session: session.view() };
    },
    /** The interviewer speaks up after a silence (021 FR-014, D-345). */
    nudge: async (id: string) => {
      const { session, round } = await codingRound(id);
      return session.interject(
        (elapsedMs) => round.nextNudge(elapsedMs),
        (elapsedMs, text) => round.recordNudge(elapsedMs, text),
      );
    },
    /** The saved scene of a session, live or ended (020). */
    diagram: async (id: string) => {
      if (!sessions.has(id)) await stored(id);
      return store.readDiagram(id);
    },
    resume: async (id: string) => (await live(id)).resume(),
    end: async (id: string) => (sessions.has(id) ? sessions.get(id)!.end() : get(id)),
  };
}

export type PracticeService = ReturnType<typeof createPracticeService>;

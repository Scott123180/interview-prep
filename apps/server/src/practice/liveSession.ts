import {
  type AiUsedInfo,
  type AnswerNote,
  type CoachHint,
  coachHintToFile,
  hintsFor,
  MAX_HINTS_PER_QUESTION,
  computeDelivery,
  type DeliveryEntry,
  type TimeToStartEntry,
  type RecordingView,
  type Transcript,
  MAX_FOLLOW_UPS,
  type PracticeSetup,
  type SessionFrontMatter,
  type SessionPhase,
  type SessionView,
  timeLimitMs,
  type TranscriptEntry,
  type TurnEvent,
  type TurnFailure,
} from '@interview-prep/shared';
import { AiFailure, isAiFailure, type LlmConversation } from '../ai/index.ts';
import { type Channel, createChannel } from './channel.ts';
import { PracticeError } from './errors.ts';
import { type InterviewerPrompts, plainTranscript } from './interviewerPrompts.ts';
import { SYSTEM_PROMPT_ID } from './interviewerPrompts.ts';
import { createMarkerFilter } from './markers.ts';
import type { PlannedQuestion, Round, RoundTurn } from './round.ts';
import { renderSessionFile } from './sessionFile.ts';
import { type InterviewerTurnKind, type Marker, nextStep, smallTalkStep, type Step, turnKind } from './steps.ts';
import type { SessionStore } from './store.ts';

export type { PlannedQuestion } from './round.ts';

export interface LiveSessionInit {
  id: string;
  file: string;
  setup: PracticeSetup;
  labels: SessionView['labels'];
  ai: AiUsedInfo;
  questions: PlannedQuestion[];
  /** The rendered interviewer system prompt. */
  system: string;
  startedAt: number;
}

export interface LiveSessionDeps {
  interviewer: { openConversation(request: { promptId: string; system: string }): LlmConversation };
  prompts: InterviewerPrompts;
  store: SessionStore;
  now(): number;
  /** Called once when the session stops being active (closing turn or End), after it is saved (011). */
  onEnded?: ((view: SessionView) => Promise<void>) | undefined;
  /** Voice answers (016): the filler list and whether to keep audio. */
  voice?: { fillers(): readonly string[]; keepAudio(): Promise<boolean> } | undefined;
  /** A system design (020) or coding (021) round on the round seam (D-348); absent for other types. */
  round?: Round | undefined;
}

/** What a coach hint is about (029): the question waiting for an answer and its transcript so far. */
export interface HintContext {
  number: number;
  question: PlannedQuestion;
  entries: TranscriptEntry[];
  hints: CoachHint[];
  elapsedMs: number;
}

/** A 006 step, or a round's own step name. */
type AnyStep = Step | string;

/** A transcribed recording held until the answer that sends it (research R5, D-249). */
export interface PendingRecording {
  id: string;
  bytes: Uint8Array;
  mime: string;
  transcript: Transcript;
}

const AUDIO_EXTENSIONS: Record<string, string> = { 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/x-wav': 'wav' };
const audioExtension = (mime: string) => AUDIO_EXTENSIONS[mime.split(';')[0]!.trim().toLowerCase()] ?? 'webm';

type FileStatus = SessionFrontMatter['status'];

const iso = (ms: number) => new Date(ms).toISOString();
const fileLength = (length: PracticeSetup['length']): SessionFrontMatter['length'] => (length.kind === 'questions' ? { questions: length.count } : { minutes: length.minutes });
const hintRefused = (message: string) => new PracticeError('hint_refused', message, 409);
const refuse = (code: 'session_busy' | 'session_ended' | 'session_paused' | 'invalid_request', message: string) => new PracticeError(code, message, code === 'invalid_request' ? 400 : 409);

/** One session's state machine around one interviewer conversation (data-model.md, research R2-R4). */
export function createLiveSession(init: LiveSessionInit, deps: LiveSessionDeps) {
  const { setup, questions } = init;
  const round = deps.round;
  const limit = timeLimitMs(setup.length);
  const entries: TranscriptEntry[] = [];
  let asked = 0;
  let followUps = 0;
  let phase: SessionPhase = 'interviewer';
  let status: FileStatus = 'active';
  let pausedMs = 0;
  let pausedAt: number | undefined;
  let endedAt: number | undefined;
  let pending: { step: AnyStep; message: string } | undefined;
  let conversation: LlmConversation | undefined;
  let failure: TurnFailure | null = null;
  let busy = false;
  let generation = 0;
  let running: Promise<void> = Promise.resolve();
  let scratchpad = '';
  let recording: PendingRecording | undefined;
  const delivery: DeliveryEntry[] = [];
  const starts: TimeToStartEntry[] = [];
  /** Notes after each answer and coach hints (029). */
  const notes: AnswerNote[] = [];
  const hints: CoachHint[] = [];
  /** Session time when the interviewer's last turn was applied: the earliest an answer can start (026). */
  let readyAt: number | undefined;
  /** Small talk before question 1 (028): on until question 1 is asked; the candidate's replies so far. */
  let warming = setup.smallTalk === true && !round;
  let smallTalkReplies = 0;

  const elapsed = () => {
    const end = endedAt ?? deps.now();
    return Math.max(0, end - init.startedAt - pausedMs - (pausedAt === undefined ? 0 : end - pausedAt));
  };
  const timeUp = () => limit !== null && elapsed() >= limit;

  function frontMatter(): SessionFrontMatter {
    return {
      id: init.id,
      started: iso(init.startedAt),
      ...(endedAt === undefined ? {} : { ended: iso(endedAt) }),
      status,
      type: setup.type,
      level: setup.level,
      persona: setup.persona,
      pushback: setup.pushback,
      feedback: setup.feedback,
      length: fileLength(setup.length),
      source: setup.source,
      ai: init.ai,
      paused_ms: pausedMs,
      questions: questions.slice(0, asked).map((q) => q.id),
      ...(setup.role ? { role: setup.role.slug } : {}),
      ...(setup.role?.round ? { round: setup.role.round } : {}),
      ...(setup.answerBy ? { answer_by: setup.answerBy } : {}),
      ...(setup.interviewerVoice !== undefined ? { interviewer_voice: setup.interviewerVoice } : {}),
      ...(setup.story ? { story: setup.story.slug } : {}),
      ...(setup.loop ? { loop: setup.loop } : {}),
      ...(setup.smallTalk ? { small_talk: true } : {}),
      delivery: [...delivery],
      time_to_start: [...starts],
      answer_notes: [...notes],
      coach_hints: hints.map(coachHintToFile),
      ...(round ? round.frontMatter() : {}),
    };
  }

  const persist = () => deps.store.write(init.id, renderSessionFile({ frontMatter: frontMatter(), entries, titles: questions.slice(0, asked).map((q) => q.title), typeName: init.labels.type }));

  function view(): SessionView {
    return {
      id: init.id,
      file: init.file,
      setup,
      labels: init.labels,
      ai: init.ai,
      status,
      paused: pausedAt !== undefined,
      phase,
      busy,
      questionNumber: asked,
      questionCount: questions.length,
      followUpsAsked: followUps,
      startedAt: iso(init.startedAt),
      endedAt: endedAt === undefined ? null : iso(endedAt),
      elapsedMs: elapsed(),
      remainingMs: limit === null ? null : Math.max(0, limit - elapsed()),
      transcript: [...entries],
      questions: questions.slice(0, asked).map((q) => ({ id: q.id, title: q.title })),
      scratchpad,
      failure,
      delivery: [...delivery],
      timeToStart: [...starts],
      answerNotes: [...notes],
      coachHints: [...hints],
      ...(round ? round.view(elapsed()) : {}),
    };
  }

  async function dropConversation(): Promise<void> {
    const current = conversation;
    conversation = undefined;
    // Closing must never throw: a conversation whose provider failed to open rejects here too.
    await current?.close().catch((error: unknown) => console.error('Closing the interviewer conversation failed', error));
  }

  /** The conversation to send on; a new one after a failure gets the transcript first (D-081). */
  function messageFor(message: string): { to: LlmConversation; text: Promise<string> } {
    if (conversation) return { to: conversation, text: Promise.resolve(message) };
    conversation = deps.interviewer.openConversation({ promptId: round ? round.promptId : SYSTEM_PROMPT_ID, system: init.system });
    const lastTurn = entries.findLastIndex((e) => e.speaker === 'interviewer');
    const text = lastTurn === -1 ? Promise.resolve(message) : resumeMessage(plainTranscript(entries.slice(0, lastTurn + 1)), message);
    return { to: conversation, text };
  }

  /** A restarted conversation gets the transcript, and in a round its whole board or code again (020 research R3). */
  async function resumeMessage(transcript: string, message: string): Promise<string> {
    const board = round ? await round.resumeContext() : '';
    return deps.prompts.resume(transcript, board ? `${board}\n\n${message}` : message);
  }

  async function stream(channel: Channel<TurnEvent>, step: AnyStep, message: string, turn: number) {
    const { to, text } = messageFor(message);
    const filter = createMarkerFilter();
    let reply = '';
    const show = (piece: string) => {
      reply += piece;
      if (piece && turn === generation) channel.push({ type: 'text', text: piece });
    };
    for await (const piece of to.send(await text)) show(filter.push(piece));
    show(filter.end());
    if (!reply.trim()) throw new AiFailure('invalid_output', init.ai.provider, 'The reply was empty');
    const marker = filter.marker();
    const kind = round ? round.turnKind(step, marker) : turnKind(step as Step, marker);
    return { kind, marker, text: reply.trim() };
  }

  async function applyTurn(kind: InterviewerTurnKind, text: string, marker?: Marker): Promise<void> {
    if (kind === 'question') {
      asked += 1;
      followUps = 0;
      warming = false;
      // A round's replies are all follow-ups of its one question; the 006 limit does not apply.
    } else if (kind === 'follow-up' && !round) followUps += 1;
    round?.onReply(kind, marker);
    entries.push({ speaker: 'interviewer', kind, question: kind === 'closing' ? null : asked, text });
    pending = undefined;
    phase = kind === 'closing' ? 'done' : 'answer';
    readyAt = elapsed();
    if (kind === 'closing') {
      status = 'completed';
      endedAt = deps.now();
      await dropConversation();
      await round?.finish(elapsed());
    }
    // A failed save must not undo the reply: the next change rewrites the whole file (D-088).
    await persist().catch((error: unknown) => console.error('Saving the session after a reply failed', error));
    if (kind === 'closing') await deps.onEnded?.(view());
  }

  async function failed(error: unknown): Promise<TurnFailure> {
    await dropConversation();
    if (isAiFailure(error)) return { kind: error.kind, message: error.userMessage };
    console.error('Interviewer turn failed', error);
    return { kind: 'crashed', message: `Something went wrong on the app server: ${(error as Error).message}` };
  }

  async function runTurn(channel: Channel<TurnEvent>, step: AnyStep, message: string, turn: number): Promise<void> {
    try {
      const reply = await stream(channel, step, message, turn);
      if (turn !== generation) return;
      await applyTurn(reply.kind, reply.text, reply.marker);
      busy = false;
      channel.push({ type: 'done', session: view() });
    } catch (error) {
      if (turn !== generation) return;
      failure = await failed(error);
      busy = false;
      channel.push({ type: 'failure', failure, session: view() });
    } finally {
      if (turn === generation) busy = false;
      channel.close();
    }
  }

  function checkCanTurn(answer: string | undefined): void {
    if (status !== 'active') throw refuse('session_ended', 'This interview has ended.');
    if (busy) throw refuse('session_busy', 'The interviewer is still replying.');
    if (pausedAt !== undefined) throw refuse('session_paused', 'The interview is paused. Resume it first.');
    if (phase === 'answer' && answer === undefined) throw refuse('invalid_request', 'Send your answer.');
    if (phase === 'interviewer' && answer !== undefined) throw refuse('invalid_request', 'Wait for the interviewer before answering.');
  }

  /** The delivery entry of a voice answer; its audio is written only when keep audio is on (FR-022). */
  async function deliveryEntry(answer: string, held: PendingRecording, number: number): Promise<DeliveryEntry> {
    const metrics = computeDelivery(answer, held.transcript, deps.voice?.fillers() ?? []);
    // A failed settings read must not fail the turn after the answer is already recorded.
    const keep = await (deps.voice?.keepAudio() ?? Promise.resolve(false)).catch((error: unknown) => {
      console.error('Reading the keep audio setting failed', error);
      return false;
    });
    if (!keep) return { answer: number, ...metrics };
    const audio = `audio/answer-${number}.${audioExtension(held.mime)}`;
    try {
      await deps.store.writeAudio(init.id, audio, held.bytes);
      return { answer: number, ...metrics, audio };
    } catch (error) {
      console.error('Saving the answer audio failed', error);
      return { answer: number, ...metrics };
    }
  }

  function heldRecording(id: string | undefined): PendingRecording | undefined {
    if (id === undefined) return undefined;
    if (recording?.id !== id) throw refuse('invalid_request', 'That recording is no longer available. Record your answer again.');
    return recording;
  }

  /** The 006 step and message after an answer. */
  async function answerMessage(answer: string): Promise<{ step: AnyStep; message: string; commit?: RoundTurn['commit'] }> {
    const late = timeUp();
    const step = nextStep({ asked, planned: questions.length, followUps, timeUp: late });
    const message = await deps.prompts.afterAnswer(answer, { step: step as Exclude<Step, 'open'>, followUpsLeft: MAX_FOLLOW_UPS - followUps, current: questions[asked - 1]!, next: questions[asked], nextNumber: asked + 1, timeUp: late });
    return { step, message };
  }

  const clock = () => ({ elapsedMs: elapsed(), timeLeftMs: limit === null ? null : Math.max(0, limit - elapsed()), timeUp: timeUp() });
  /** The opening: small talk first when the session has it (028), else question 1. */
  async function opening(): Promise<{ step: AnyStep; message: string }> {
    if (warming) return { step: 'small-talk-open', message: await deps.prompts.smallTalkOpen() };
    return { step: 'open', message: await (round ? round.open(questions[0]!) : deps.prompts.open(questions[0]!)) };
  }

  /** After a small-talk reply: chat once more or move on, then move on (028, research R3). */
  async function smallTalkMessage(answer: string): Promise<{ step: AnyStep; message: string; commit: RoundTurn['commit'] }> {
    const step = smallTalkStep(smallTalkReplies + 1);
    const message = await deps.prompts.afterSmallTalk(answer, { step, question: questions[0]! });
    return { step, message, commit: () => void (smallTalkReplies += 1) };
  }

  /** The browser's time to start, capped at the session time since the interviewer finished (026, D-448). */
  function recordStart(answerNumber: number, startMs: number | undefined): void {
    if (startMs === undefined || readyAt === undefined) return;
    const capped = Math.max(0, Math.min(startMs, elapsed() - readyAt));
    starts.push({ answer: answerNumber, seconds: Math.round(capped / 100) / 10 });
  }

  /** Record the answer and decide the message for the interviewer's next turn. */
  async function prepare(answer: string | undefined, recordingId?: string, startMs?: number): Promise<{ step: AnyStep; message: string }> {
    const held = heldRecording(recordingId);
    if (answer === undefined) return pending ?? (await opening());
    const smallTalk = warming;
    // Render first: a prompt error must not leave the answer recorded while the client offers it again.
    const next: { step: AnyStep; message: string; commit?: RoundTurn['commit'] } = smallTalk ? await smallTalkMessage(answer) : round ? await round.afterAnswer(answer, clock()) : await answerMessage(answer);
    if (status !== 'active') throw refuse('session_ended', 'This interview has ended.');
    entries.push({ speaker: 'you', kind: 'answer', question: asked, text: answer });
    const answerNumber = entries.filter((e) => e.speaker === 'you').length;
    // Any answer ends the turn's recording: a typed answer must not leave one for the next question.
    recording = undefined;
    // Small-talk replies are not measured: delivery, time to start and audio are for interview answers (028, D-465).
    if (held && !smallTalk) delivery.push(await deliveryEntry(answer, held, answerNumber));
    if (!smallTalk) recordStart(answerNumber, startMs);
    next.commit?.(answerNumber);
    phase = 'interviewer';
    pending = { step: next.step, message: next.message };
    await persist();
    return pending;
  }

  /** Start the interviewer's next turn; its events stream from the returned channel (FR-014, FR-022, FR-023). */
  async function startTurn(answer?: string, recordingId?: string, startMs?: number): Promise<AsyncIterable<TurnEvent>> {
    checkCanTurn(answer);
    busy = true;
    try {
      pending = await prepare(answer, recordingId, startMs);
    } catch (error) {
      busy = false;
      throw error;
    }
    // The interview may have ended while the turn was being prepared.
    if (status !== 'active') throw refuse('session_ended', 'This interview has ended.');
    failure = null;
    generation += 1;
    const channel = createChannel<TurnEvent>();
    running = runTurn(channel, pending.step, pending.message, generation).catch((error: unknown) => console.error('Interviewer turn crashed', error));
    return channel;
  }

  async function pause(): Promise<SessionView> {
    if (status !== 'active') throw refuse('session_ended', 'This interview has ended.');
    if (busy) throw refuse('session_busy', 'Wait for the interviewer to finish before pausing.');
    pausedAt ??= deps.now();
    await persist();
    return view();
  }

  async function resume(): Promise<SessionView> {
    if (pausedAt !== undefined) {
      pausedMs += deps.now() - pausedAt;
      pausedAt = undefined;
      await persist();
    }
    return view();
  }

  async function end(): Promise<SessionView> {
    if (status !== 'active') return view();
    if (pausedAt !== undefined) await resume();
    generation += 1;
    busy = false;
    status = 'ended-early';
    phase = 'done';
    endedAt = deps.now();
    pending = undefined;
    failure = null;
    recording = undefined;
    await dropConversation();
    await round?.finish(elapsed());
    await persist();
    await deps.onEnded?.(view());
    return view();
  }

  /** May a recording be made now? The same rules as sending an answer (contracts/api.md). */
  function checkCanRecord(): void {
    checkCanTurn('');
  }

  /** Hold a transcribed recording (replacing any earlier one) and describe it. */
  function holdRecording(held: PendingRecording): RecordingView {
    checkCanRecord();
    recording = held;
    return { id: held.id, transcript: held.transcript, delivery: computeDelivery(held.transcript.text, held.transcript, deps.voice?.fillers() ?? []) };
  }

  function checkActive(): void {
    if (status !== 'active') throw refuse('session_ended', 'This interview has ended.');
  }

  /** A round's own change (a board save, a run, a hint): only while the session runs; saved after. */
  async function update<T>(change: (elapsedMs: number) => Promise<T> | T): Promise<T> {
    checkActive();
    const result = await change(elapsed());
    await persist();
    return result;
  }

  /** An interviewer line between turns (021's silence nudge): only while waiting for an answer. */
  async function interject(line: (elapsedMs: number) => Promise<string> | string, spoken?: (elapsedMs: number, text: string) => void): Promise<SessionView> {
    const canSpeak = () => {
      checkActive();
      if (busy || phase !== 'answer' || pausedAt !== undefined || asked === 0) throw new PracticeError('nudge_refused', 'The interviewer cannot speak up right now.', 409);
    };
    canSpeak();
    const text = await line(elapsed());
    canSpeak(); // an answer may have started while the line was read
    entries.push({ speaker: 'interviewer', kind: 'follow-up', question: asked, text });
    spoken?.(elapsed(), text);
    await persist();
    return view();
  }

  /** Make a round's phase current at the elapsed time (020 FR-011); no interviewer turn starts (D-331). */
  async function setPhase(id: string): Promise<SessionView> {
    if (!round) throw new PracticeError('not_design', 'This session has no phases.', 409);
    checkActive();
    if (round.setPhase(id, elapsed())) await persist();
    return view();
  }

  /** The question a coach hint is about; refused when no hint can be given now (029, FR-015, FR-016). */
  function hintContext(): HintContext {
    if (status !== 'active') throw hintRefused('The interview has ended.');
    if (round) throw hintRefused('Coach hints are for behavioral, people management and open-ended interviews.');
    if (pausedAt !== undefined) throw hintRefused('Paused. Resume the interview to ask for a hint.');
    if (warming || asked === 0) throw hintRefused('Hints start with question 1.');
    if (busy || phase !== 'answer') throw hintRefused("Wait for the interviewer's question.");
    const given = hintsFor(hints, asked);
    if (given.length >= MAX_HINTS_PER_QUESTION) throw new PracticeError('no_more_hints', `You have had ${MAX_HINTS_PER_QUESTION} hints for this question.`, 409);
    return { number: asked, question: questions[asked - 1]!, entries: entries.filter((e) => e.question === asked), hints: given, elapsedMs: elapsed() };
  }

  /** Save a hint the coach gave (029); kept even if the interview moved on or ended meanwhile. */
  async function addHint(hint: CoachHint): Promise<SessionView> {
    hints.push(hint);
    if (status === 'active') await persist();
    else await saveHelpOnly();
    return view();
  }

  /** Save a note on an answer, replacing an earlier one for it (029); also after the interview ended. */
  async function addNote(note: AnswerNote): Promise<SessionView> {
    const at = notes.findIndex((n) => n.answer === note.answer);
    if (at === -1) notes.push(note);
    else notes[at] = note;
    notes.sort((a, b) => a.answer - b.answer);
    if (status === 'active') await persist();
    else await saveHelpOnly();
    return view();
  }

  /**
   * After the end, only the notes and hints change in the file on disk: it may have changed since
   * (Delete saved audio drops the audio references), and a note can arrive minutes later. A file
   * that is gone or unreadable is left alone; the note or hint stays in this view.
   */
  async function saveHelpOnly(): Promise<void> {
    const read = await deps.store.read(init.id);
    if (!read.ok) return;
    const { frontMatter: saved, entries: lines, titles } = read.record;
    await deps.store.write(init.id, renderSessionFile({ frontMatter: { ...saved, answer_notes: [...notes], coach_hints: hints.map(coachHintToFile) }, entries: lines, titles, typeName: init.labels.type }));
  }

  async function saveScratchpad(text: string): Promise<string> {
    scratchpad = text;
    await deps.store.writeScratchpad(init.id, text);
    return iso(deps.now());
  }

  return { view, persist, hintContext, addHint, addNote, startTurn, pause, resume, end, saveScratchpad, update, interject, setPhase, checkCanRecord, holdRecording, elapsed, idle: () => running };
}

export type LiveSession = ReturnType<typeof createLiveSession>;

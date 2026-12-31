import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PracticeSetup, SessionView, TurnEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader, type LlmConversation } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';
import { createLiveSession, type PlannedQuestion } from './liveSession.ts';
import { readSessionText } from './sessionFile.ts';
import { fileView } from './sessionView.ts';
import { createSessionStore } from './store.ts';

const tempDir = useTempDir();
const prompts = createInterviewerPrompts(createPromptLoader());

type Reply = string | AiFailure;

/** A scripted interviewer: replies in order across conversations; records messages, opens and closes. */
function scriptedInterviewer(replies: Reply[], closeFails = false) {
  const log = { sent: [] as string[], opened: 0, closed: 0 };
  return {
    log,
    openConversation(): LlmConversation {
      log.opened += 1;
      return {
        async *send(message: string) {
          log.sent.push(message);
          const reply = replies.shift();
          if (reply === undefined) throw new AiFailure('crashed', 'fake', 'no reply scripted');
          if (reply instanceof AiFailure) throw reply;
          yield* reply.match(/\S+\s*/g) ?? [];
        },
        close: async () => {
          log.closed += 1;
          if (closeFails) throw new AiFailure('not_installed', 'fake', 'never opened');
        },
      };
    },
  };
}

const question = (n: number): PlannedQuestion => ({ id: `q-${n}`, title: `Question ${n} title`, text: `Tell me about thing ${n}.`, followUps: [`Hint ${n}?`] });

const setup = (length: PracticeSetup['length'] = { kind: 'questions', count: 3 }): PracticeSetup => ({
  type: 'behavioral',
  level: 'senior_em',
  persona: 'bar-raiser',
  pushback: 'high',
  source: { kind: 'random' },
  length,
  feedback: 'end',
});

interface SessionOptions {
  count?: number;
  length?: PracticeSetup['length'];
  prompts?: Partial<typeof prompts>;
  /** Make the n-th session.md write (1-based, counting the first save) fail. */
  failWrite?: number;
  closeFails?: boolean;
  /** The role the session is for (011). */
  role?: PracticeSetup['role'];
  /** The loop the session is a round of (023). */
  loop?: PracticeSetup['loop'];
  onEnded?: (view: SessionView) => Promise<void>;
  /** Open with small talk (028). */
  smallTalk?: boolean;
  /** Voice answers (016): keep audio on or off. */
  voice?: { keepAudio: boolean };
}

async function session(replies: Reply[], options: SessionOptions = {}) {
  const dir = await tempDir();
  await mkdir(join(dir, 'library'));
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir: join(dir, 'library') });
  const realStore = createSessionStore(content);
  let writes = 0;
  const store: typeof realStore = {
    ...realStore,
    write: async (id, text) => {
      writes += 1;
      if (writes === options.failWrite) throw new Error('disk full');
      return realStore.write(id, text);
    },
  };
  const clock = { now: Date.UTC(2026, 11, 21, 9, 30) };
  const { id, file } = await store.allocate(new Date(clock.now), 'behavioral', 'bar-raiser');
  const interviewer = scriptedInterviewer(replies, options.closeFails);
  const live = createLiveSession(
    {
      id,
      file,
      setup: { ...setup(options.length), ...(options.role ? { role: options.role } : {}), ...(options.loop ? { loop: options.loop } : {}), ...(options.smallTalk ? { smallTalk: true } : {}) },
      labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Bar raiser' },
      ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' },
      questions: Array.from({ length: options.count ?? 3 }, (_, i) => question(i + 1)),
      system: 'SYSTEM',
      startedAt: clock.now,
    },
    {
      interviewer,
      prompts: { ...prompts, ...options.prompts },
      store,
      now: () => clock.now,
      onEnded: options.onEnded,
      voice: options.voice ? { fillers: () => ['um'], keepAudio: async () => options.voice!.keepAudio } : undefined,
    },
  );
  await live.persist();
  const fileRecord = async () => {
    const read = readSessionText(await readFile(file, 'utf8'), file);
    if (!read.ok) throw new Error(read.issue.message);
    return read.record;
  };
  return { live, interviewer, clock, file, fileRecord, store, id };
}

async function drain(events: AsyncIterable<TurnEvent>): Promise<{ text: string; last: TurnEvent | undefined }> {
  let text = '';
  let last: TurnEvent | undefined;
  for await (const event of events) {
    if (event.type === 'text') text += event.text;
    last = event;
  }
  return { text, last };
}

const turn = async (live: Awaited<ReturnType<typeof session>>['live'], answer?: string) => drain(await live.startTurn(answer));

describe('a live session: turns', () => {
  it('opens with the first question, streamed, and records it in the file', async () => {
    const { live, interviewer, fileRecord } = await session(['Hi there. Tell me about thing 1.']);
    const { text, last } = await turn(live);

    expect(text).toBe('Hi there. Tell me about thing 1.');
    expect(last).toMatchObject({ type: 'done', session: { phase: 'answer', questionNumber: 1, questionCount: 3, busy: false } });
    expect(interviewer.log.sent[0]).toContain('Tell me about thing 1.');
    const record = await fileRecord();
    expect(record.frontMatter.questions).toEqual(['q-1']);
    expect(record.entries).toEqual([{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Hi there. Tell me about thing 1.' }]);
    expect(record.titles).toEqual(['Question 1 title']);
  });

  it('saves the answer before the reply starts', async () => {
    const { live, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    const events = await live.startTurn('My answer.');

    expect((await fileRecord()).entries.at(-1)).toEqual({ speaker: 'you', kind: 'answer', question: 1, text: 'My answer.' });
    await drain(events);
  });

  it('keeps the question number on a follow-up and strips the marker', async () => {
    const { live, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why that?']);
    await turn(live);
    const { text, last } = await turn(live, 'Because.');

    expect(text).toBe('Why that?');
    expect(last).toMatchObject({ session: { questionNumber: 1, followUpsAsked: 1, phase: 'answer' } });
    expect((await fileRecord()).entries.at(-1)).toEqual({ speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why that?' });
  });

  it('moves on after two follow-ups even if the interviewer asks a third', async () => {
    const { live, interviewer } = await session(['Q1?', '[[FOLLOW_UP]] F1?', '[[FOLLOW_UP]] F2?', '[[FOLLOW_UP]] Q2 really?']);
    await turn(live);
    await turn(live, 'A');
    await turn(live, 'B');
    const { last } = await turn(live, 'C');

    expect(interviewer.log.sent[3]).toContain('no more follow-ups');
    expect(last).toMatchObject({ session: { questionNumber: 2, followUpsAsked: 0 } });
  });

  it('asks the next question, then closes after the last one and completes the session', async () => {
    const { live, interviewer, fileRecord } = await session(['Q1?', '[[NEXT]] Q2?', '[[END]] Thanks, bye.'], { count: 2 });
    await turn(live);
    expect((await turn(live, 'A1')).last).toMatchObject({ session: { questionNumber: 2 } });
    const { last } = await turn(live, 'A2');

    expect(interviewer.log.sent[2]).toContain('last question');
    expect(last).toMatchObject({ session: { phase: 'done', status: 'completed', endedAt: expect.any(String) } });
    const record = await fileRecord();
    expect(record.frontMatter).toMatchObject({ status: 'completed', ended: expect.any(String), questions: ['q-1', 'q-2'] });
    expect(record.entries.at(-1)).toEqual({ speaker: 'interviewer', kind: 'closing', question: null, text: 'Thanks, bye.' });
    expect(interviewer.log.closed).toBe(1);
  });

  it('closes instead of asking a new question once a minute length has run out', async () => {
    const { live, clock, interviewer } = await session(['Q1?', '[[NEXT]] Bye.'], { length: { kind: 'minutes', minutes: 15 }, count: 2 });
    await turn(live);
    clock.now += 15 * 60_000;
    expect(live.view()).toMatchObject({ remainingMs: 0 });
    const { last } = await turn(live, 'A1');

    expect(interviewer.log.sent[1]).toContain('time for this interview is up');
    expect(last).toMatchObject({ session: { phase: 'done', status: 'completed' } });
  });

  it('refuses a second turn while one runs, an answer in the wrong phase, and a missing answer', async () => {
    const { live } = await session(['Q1?', 'R']);
    await expect(live.startTurn('too early')).rejects.toMatchObject({ code: 'invalid_request', status: 400 });
    const first = await live.startTurn();
    await expect(live.startTurn()).rejects.toMatchObject({ code: 'session_busy', status: 409 });
    await drain(first);
    await expect(live.startTurn()).rejects.toMatchObject({ code: 'invalid_request', status: 400 });
  });

  it('finishes and saves a turn nobody reads (the browser went away)', async () => {
    const { live, fileRecord } = await session(['Q1?']);
    await live.startTurn();
    await live.idle();

    expect(live.view()).toMatchObject({ busy: false, phase: 'answer', questionNumber: 1 });
    expect((await fileRecord()).entries).toHaveLength(1);
  });

  it('describes itself in the view', async () => {
    const { live, file, id, clock } = await session([]);
    clock.now += 5000;
    expect(live.view()).toMatchObject({
      id,
      file,
      labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Bar raiser' },
      ai: { provider: 'fake' },
      status: 'active',
      paused: false,
      phase: 'interviewer',
      questionNumber: 0,
      elapsedMs: 5000,
      remainingMs: null,
      transcript: [],
      questions: [],
      failure: null,
      startedAt: '2026-12-21T09:30:00.000Z',
    });
  });
});

describe('a live session: time to start (026, D-448)', () => {
  it('saves the time to start of an answer in seconds with one decimal, in the view and the file', async () => {
    const { live, clock, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    clock.now += 10_000;

    await drain(await live.startTurn('My answer.', undefined, 4_237));

    expect(live.view().timeToStart).toEqual([{ answer: 1, seconds: 4.2 }]);
    expect((await fileRecord()).frontMatter.time_to_start).toEqual([{ answer: 1, seconds: 4.2 }]);
  });

  it('caps the time at the session time since the interviewer finished, leaving out a pause', async () => {
    const { live, clock } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    clock.now += 3_000;
    await live.pause();
    clock.now += 60_000;
    await live.resume();
    clock.now += 2_000;

    await drain(await live.startTurn('My answer.', undefined, 50_000));

    expect(live.view().timeToStart).toEqual([{ answer: 1, seconds: 5 }]);
  });

  it('records nothing for an answer without a time, and writes no empty list to the file', async () => {
    const { live, file } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);

    await drain(await live.startTurn('My answer.'));

    expect(live.view().timeToStart).toEqual([]);
    expect(await readFile(file, 'utf8')).not.toContain('time_to_start');
  });

  it('numbers the entry by the answer, after earlier answers without a time', async () => {
    const { live, clock } = await session(['Q1?', '[[FOLLOW_UP]] Why?', '[[NEXT]] Q2?']);
    await turn(live);
    await turn(live, 'First.');
    clock.now += 2_000;

    await drain(await live.startTurn('Second.', undefined, 1_500));

    expect(live.view().timeToStart).toEqual([{ answer: 2, seconds: 1.5 }]);
  });

  it('reads the entries back from the file in the file view', async () => {
    const { live, clock, file, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    clock.now += 5_000;
    await drain(await live.startTurn('My answer.', undefined, 3_000));

    const content = await createContentLibrary({ builtInDir: join(file, 'none'), libraryDir: undefined });
    const view = fileView({ ok: true, file, record: await fileRecord(), scratchpad: '', notes: '', code: {} }, content);
    expect(view.timeToStart).toEqual([{ answer: 1, seconds: 3 }]);
  });
});

describe('a live session: pause, end and scratchpad', () => {
  it('stops the clock while paused and refuses turns until resumed', async () => {
    const { live, clock, fileRecord } = await session(['Q1?', 'R'], { length: { kind: 'minutes', minutes: 15 } });
    await turn(live);
    await live.pause();
    clock.now += 60_000;

    expect(live.view()).toMatchObject({ paused: true, elapsedMs: 0, remainingMs: 900_000 });
    await expect(live.startTurn('A')).rejects.toMatchObject({ code: 'session_paused', status: 409 });
    await live.resume();
    clock.now += 1000;
    expect(live.view()).toMatchObject({ paused: false, elapsedMs: 1000 });
    expect((await fileRecord()).frontMatter.paused_ms).toBe(60_000);
  });

  it('cannot pause while the interviewer replies', async () => {
    const { live } = await session(['Q1?']);
    const events = await live.startTurn();
    await expect(live.pause()).rejects.toMatchObject({ code: 'session_busy' });
    await drain(events);
  });

  it('ends early: records the end, closes the conversation and refuses more turns', async () => {
    const { live, interviewer, fileRecord } = await session(['Q1?']);
    await turn(live);
    const view = await live.end();

    expect(view).toMatchObject({ status: 'ended-early', phase: 'done', endedAt: expect.any(String) });
    expect(interviewer.log.closed).toBe(1);
    expect((await fileRecord()).frontMatter).toMatchObject({ status: 'ended-early', ended: expect.any(String) });
    await expect(live.startTurn('A')).rejects.toMatchObject({ code: 'session_ended', status: 409 });
    expect(await live.end()).toEqual(view);
  });

  it('drops the text of a turn still running when the session ends', async () => {
    const { live, fileRecord } = await session(['Q1?']);
    const events = await live.startTurn();
    await live.end();
    await drain(events);

    expect(live.view().transcript).toEqual([]);
    expect((await fileRecord()).entries).toEqual([]);
  });

  it('saves the scratchpad and never sends it to the interviewer', async () => {
    const { live, interviewer, store, id } = await session(['Q1?', '[[FOLLOW_UP]] F?']);
    await turn(live);
    await live.saveScratchpad('SECRET NOTES');
    await turn(live, 'Answer');

    expect(live.view().scratchpad).toBe('SECRET NOTES');
    expect(await store.read(id)).toMatchObject({ ok: true, scratchpad: 'SECRET NOTES' });
    expect(interviewer.log.sent.some((m) => m.includes('SECRET'))).toBe(false);
  });
});

describe('a loop round (023)', () => {
  it('records the loop link in the front matter, and the file view reads it back as the setup', async () => {
    const loop = { id: '2026-12-30-em-loop', round: 2, of: 3 };
    const { file, fileRecord } = await session([], { loop });
    const record = await fileRecord();
    expect(record.frontMatter.loop).toEqual(loop);
    const content = await createContentLibrary({ builtInDir: join(file, 'none'), libraryDir: undefined });
    expect(fileView({ ok: true, file, record, scratchpad: '', notes: '', code: {} }, content).setup.loop).toEqual(loop);
  });

  it('writes no loop for a single session', async () => {
    const { fileRecord } = await session([]);
    expect((await fileRecord()).frontMatter.loop).toBeUndefined();
  });
});

describe('a live session for a role (011)', () => {
  it('records the role and round in the front matter', async () => {
    const { fileRecord } = await session([], { role: { slug: 'northwind', round: 'Onsite' } });
    expect((await fileRecord()).frontMatter).toMatchObject({ role: 'northwind', round: 'Onsite' });
  });

  it('calls onEnded once, after the closing turn is saved', async () => {
    const ended: SessionView[] = [];
    const { live, fileRecord } = await session(['Q1?', '[[END]] Bye.'], { count: 1, onEnded: async (v) => void ended.push(v) });
    await turn(live);
    await turn(live, 'A1');
    expect(ended).toHaveLength(1);
    expect(ended[0]).toMatchObject({ status: 'completed', transcript: expect.arrayContaining([expect.objectContaining({ kind: 'answer' })]) });
    expect((await fileRecord()).frontMatter.status).toBe('completed');
    await live.end();
    expect(ended).toHaveLength(1);
  });

  it('calls onEnded once when ended early', async () => {
    const ended: SessionView[] = [];
    const { live } = await session(['Q1?'], { onEnded: async (v) => void ended.push(v) });
    await turn(live);
    await live.end();
    await live.end();
    expect(ended.map((v) => v.status)).toEqual(['ended-early']);
  });
});

describe('a live session: AI failures', () => {
  it('reports a failed turn with the plain message, keeps the answer once and closes the conversation', async () => {
    const { live, interviewer, fileRecord } = await session(['Q1?', new AiFailure('timeout', 'fake', 'slow')]);
    await turn(live);
    const { last } = await turn(live, 'My answer');

    expect(last).toMatchObject({ type: 'failure', failure: { kind: 'timeout', message: expect.stringContaining("didn't answer in time") }, session: { phase: 'interviewer', busy: false } });
    expect(interviewer.log.closed).toBe(1);
    expect((await fileRecord()).entries.filter((e) => e.speaker === 'you')).toHaveLength(1);
  });

  it('retries the opening on a new conversation with the same message', async () => {
    const { live, interviewer } = await session([new AiFailure('not_signed_in', 'fake', 'x'), 'Q1?']);
    expect((await turn(live)).last).toMatchObject({ type: 'failure', session: { failure: { kind: 'not_signed_in' } } });
    const { last } = await turn(live);

    expect(last).toMatchObject({ type: 'done', session: { questionNumber: 1, failure: null } });
    expect(interviewer.log.opened).toBe(2);
    expect(interviewer.log.sent[1]).toBe(interviewer.log.sent[0]);
  });

  it('retries a later turn with the transcript so far, then carries on', async () => {
    const { live, interviewer } = await session(['Q1?', new AiFailure('crashed', 'fake', 'x'), '[[FOLLOW_UP]] Why?']);
    await turn(live);
    await turn(live, 'My answer');
    const { last } = await turn(live);

    expect(interviewer.log.sent[2]).toContain('Interviewer: Q1?');
    expect(interviewer.log.sent[2]).toContain('My answer');
    expect(last).toMatchObject({ type: 'done', session: { followUpsAsked: 1 } });
    expect(live.view().transcript.filter((e) => e.speaker === 'you')).toHaveLength(1);
  });

  it('reports the failure even when closing the broken conversation fails too', async () => {
    const { live } = await session([new AiFailure('model_not_offered', 'fake', 'x')], { closeFails: true });
    expect((await turn(live)).last).toMatchObject({ type: 'failure', failure: { kind: 'model_not_offered' }, session: { busy: false } });
  });

  it('keeps the answer out of the transcript when the turn prompt cannot be rendered', async () => {
    const broken = { afterAnswer: async () => Promise.reject(new Error('bad prompt')) };
    const { live } = await session(['Q1?'], { prompts: broken });
    await turn(live);

    await expect(live.startTurn('My answer')).rejects.toThrow('bad prompt');
    expect(live.view()).toMatchObject({ phase: 'answer', busy: false });
    expect(live.view().transcript.filter((e) => e.speaker === 'you')).toHaveLength(0);
  });

  it('starts no turn when the interview ends while the answer is being recorded', async () => {
    const { live, interviewer } = await session(['Q1?', 'Never sent']);
    await turn(live);
    const starting = live.startTurn('My answer').catch((error: unknown) => error);
    await live.end();

    expect(await starting).toMatchObject({ code: 'session_ended' });
    expect(interviewer.log.opened).toBe(1);
    expect(live.view()).toMatchObject({ status: 'ended-early', phase: 'done' });
  });

  it('keeps a reply whose save failed, and saves it with the next change', async () => {
    // Writes: 1 first save, 2 opening reply (fails).
    const { live, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?'], { failWrite: 2 });
    expect((await turn(live)).last).toMatchObject({ type: 'done', session: { phase: 'answer' } });
    await turn(live, 'My answer');

    expect((await fileRecord()).entries.map((e) => e.text)).toEqual(['Q1?', 'My answer', 'Why?']);
  });

  it('treats an empty reply as unusable output', async () => {
    const { live } = await session(['[[NEXT]]']);
    expect((await turn(live)).last).toMatchObject({ type: 'failure', failure: { kind: 'invalid_output' } });
  });
});

describe('small talk before question 1 (028)', () => {
  const recording = (id: string, text: string) => ({ id, bytes: new Uint8Array([1, 2]), mime: 'audio/webm', transcript: { text, durationSec: 3, segments: [], words: [], model: 'fake', device: 'fake' as const, elapsedMs: 10 } });

  it('opens with small talk: no question asked yet, the line kept at question 0', async () => {
    const { live, interviewer } = await session(['Hi there! How has your week been?'], { smallTalk: true });

    await turn(live);

    expect(interviewer.log.sent[0]).toContain('with small talk');
    expect(live.view()).toMatchObject({ questionNumber: 0, phase: 'answer', questionCount: 3 });
    expect(live.view().transcript).toEqual([{ speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi there! How has your week been?' }]);
  });

  it('moves on to question 1 when the interviewer says so after the first reply', async () => {
    const { live, interviewer } = await session(['Hi! How are you?', '[[NEXT]] Great. Let us start: tell me about thing 1.'], { smallTalk: true });
    await turn(live);

    await turn(live, 'Good, thanks. You?');

    expect(interviewer.log.sent[1]).toContain('Good, thanks. You?');
    expect(interviewer.log.sent[1]).toContain('Tell me about thing 1.');
    expect(live.view()).toMatchObject({ questionNumber: 1, questions: [{ id: 'q-1' }] });
    expect(live.view().transcript.map((e) => [e.kind, e.question])).toEqual([['small-talk', 0], ['answer', 0], ['question', 1]]);
  });

  it('keeps chatting on a reply without a move-on marker, and always asks question 1 after the second reply', async () => {
    const { live, interviewer } = await session(['Hi!', 'Oh nice, me too.', 'Anyway, tell me about thing 1.'], { smallTalk: true });
    await turn(live);
    await turn(live, 'Doing well.');
    expect(live.view()).toMatchObject({ questionNumber: 0 });

    await turn(live, 'Ready when you are.');

    expect(interviewer.log.sent[2]).toContain('the small talk is over');
    expect(live.view()).toMatchObject({ questionNumber: 1 });
    expect(live.view().transcript.at(-1)).toMatchObject({ kind: 'question', question: 1, text: 'Anyway, tell me about thing 1.' });
  });

  it('records no delivery, time to start or audio for small-talk replies, but does for interview answers', async () => {
    const { live } = await session(['Hi!', '[[NEXT]] Tell me about thing 1.', '[[FOLLOW_UP]] Why?'], { smallTalk: true, voice: { keepAudio: true } });
    await turn(live);
    live.holdRecording(recording('r1', 'Um good thanks'));
    await drain(await live.startTurn('Um good thanks', 'r1', 1200));

    live.holdRecording(recording('r2', 'We shipped it'));
    await drain(await live.startTurn('We shipped it', 'r2', 900));

    expect(live.view().delivery?.map((d) => d.answer)).toEqual([2]);
    expect(live.view().timeToStart?.map((s) => s.answer)).toEqual([2]);
    expect(live.view().delivery?.[0]?.audio).toBe('audio/answer-2.webm');
  });

  it('saves the small talk as its own section and the choice in the file', async () => {
    const { live, fileRecord } = await session(['Hi!', '[[NEXT]] Tell me about thing 1.'], { smallTalk: true });
    await turn(live);
    await turn(live, 'Good, thanks.');

    const record = await fileRecord();

    expect(record.frontMatter.small_talk).toBe(true);
    expect(record.entries.slice(0, 2)).toEqual([
      { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi!' },
      { speaker: 'you', kind: 'answer', question: 0, text: 'Good, thanks.' },
    ]);
  });

  it('gives a restarted conversation the small talk so far', async () => {
    const { live, interviewer } = await session(['Hi! Busy week?', new AiFailure('crashed', 'fake', 'boom'), 'Oh nice.'], { smallTalk: true });
    await turn(live);
    await turn(live, 'Very busy.');

    await turn(live);

    expect(interviewer.log.opened).toBe(2);
    expect(interviewer.log.sent.at(-1)).toContain('Interviewer: Hi! Busy week?');
    expect(live.view().transcript.at(-1)).toMatchObject({ kind: 'small-talk', text: 'Oh nice.' });
  });

  it('opens with question 1 as before without small talk', async () => {
    const { live, fileRecord } = await session(['Hello. Tell me about thing 1.']);

    await turn(live);

    expect(live.view()).toMatchObject({ questionNumber: 1 });
    expect((await fileRecord()).frontMatter.small_talk).toBeUndefined();
  });
});

describe('a small talk session read back from its file (028)', () => {
  it('keeps the small talk choice and the small talk lines', async () => {
    const { live, file, fileRecord } = await session(['Hi!', '[[NEXT]] Tell me about thing 1.'], { smallTalk: true });
    await turn(live);
    await turn(live, 'Good, thanks.');
    const content = await createContentLibrary({ builtInDir: join(file, 'none'), libraryDir: undefined });

    const view = fileView({ ok: true, file, record: await fileRecord(), scratchpad: '', notes: '', code: {} }, content);

    expect(view.setup.smallTalk).toBe(true);
    expect(view.transcript[0]).toMatchObject({ kind: 'small-talk', question: 0 });
  });
});

describe('coach hints and answer notes on a live session (029)', () => {
  const hint = (question: number) => ({ question, atMs: 1000, text: 'Try your launch story.', story: { slug: 'launch', title: 'Launch' }, auto: false });
  const refusedWith = (fn: () => unknown) => {
    try {
      fn();
    } catch (error) {
      return (error as { code: string; message: string });
    }
    throw new Error('not refused');
  };

  it('gives the hint context of the question waiting for an answer', async () => {
    const { live } = await session(['Hi. Tell me about thing 1.']);
    await turn(live);

    const context = live.hintContext();

    expect(context).toMatchObject({ number: 1, question: { id: 'q-1', text: 'Tell me about thing 1.' }, hints: [] });
    expect(context.entries).toEqual([{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Hi. Tell me about thing 1.' }]);
  });

  it('refuses a hint during small talk, while paused, while the interviewer replies and after the end', async () => {
    const warm = await session(['Hi! How is your week?'], { smallTalk: true });
    await turn(warm.live);
    expect(refusedWith(() => warm.live.hintContext())).toMatchObject({ code: 'hint_refused', message: expect.stringMatching(/question 1/) });

    const { live } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    expect(refusedWith(() => live.hintContext())).toMatchObject({ code: 'hint_refused' });
    await turn(live);
    await live.pause();
    expect(refusedWith(() => live.hintContext())).toMatchObject({ code: 'hint_refused', message: expect.stringMatching(/Paused/) });
    await live.resume();
    await live.end();
    expect(refusedWith(() => live.hintContext())).toMatchObject({ code: 'hint_refused', message: expect.stringMatching(/ended/) });
  });

  it('refuses a fourth hint for the same question', async () => {
    const { live } = await session(['Q1?']);
    await turn(live);
    for (let i = 0; i < 3; i += 1) await live.addHint(hint(1));

    expect(refusedWith(() => live.hintContext())).toMatchObject({ code: 'no_more_hints' });
  });

  it('saves hints and notes in the file and the view, and reads them back', async () => {
    const { live, file, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    await turn(live, 'My answer.');
    await live.addHint(hint(1));
    await live.addNote({ answer: 1, question: 1, score: 2, text: 'First try.' });
    await live.addNote({ answer: 1, question: 1, score: 3, text: 'Clear start; add the result.' });

    expect(live.view()).toMatchObject({ coachHints: [hint(1)], answerNotes: [{ answer: 1, score: 3, text: 'Clear start; add the result.' }] });
    const record = await fileRecord();
    expect(record.frontMatter.coach_hints).toEqual([{ question: 1, at_ms: 1000, text: 'Try your launch story.', story: { slug: 'launch', title: 'Launch' }, auto: false }]);
    expect(record.frontMatter.answer_notes).toEqual([{ answer: 1, question: 1, score: 3, text: 'Clear start; add the result.' }]);
    const content = await createContentLibrary({ builtInDir: join(file, 'none'), libraryDir: undefined });
    const view = fileView({ ok: true, file, record, scratchpad: '', notes: '', code: {} }, content);
    expect(view).toMatchObject({ coachHints: [hint(1)], answerNotes: [{ answer: 1, score: 3 }] });
  });

  it('still saves a note that arrives after the interview ended, changing only the notes in the file', async () => {
    const { live, file, fileRecord } = await session(['Q1?', '[[FOLLOW_UP]] Why?']);
    await turn(live);
    await turn(live, 'My answer.');
    await live.end();
    // Something else changed the file after the end (as Delete saved audio does).
    await writeFile(file, (await readFile(file, 'utf8')).replace('pushback: high', 'pushback: low'));

    await live.addNote({ answer: 1, question: 1, score: 4, text: 'Good.' });

    const record = await fileRecord();
    expect(record.frontMatter.answer_notes).toHaveLength(1);
    expect(record.frontMatter.pushback).toBe('low');
    expect(record.entries.map((e) => e.text)).toContain('My answer.');
  });

  it('writes no empty notes or hints lists to the file', async () => {
    const { live, file } = await session(['Q1?']);
    await turn(live);

    const text = await readFile(file, 'utf8');
    expect(text).not.toContain('answer_notes');
    expect(text).not.toContain('coach_hints');
  });
});

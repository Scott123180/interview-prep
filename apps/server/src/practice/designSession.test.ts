import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DesignSaveRequest, PracticeSetup, TurnEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader, type LlmConversation } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createDesignState } from './design.ts';
import { createDesignPrompts } from './designPrompts.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';
import { createLiveSession } from './liveSession.ts';
import { createDesignRound } from './designRound.ts';
import { readSessionText } from './sessionFile.ts';
import { createSessionStore } from './store.ts';

const tempDir = useTempDir();
const loader = createPromptLoader();
const prompts = createInterviewerPrompts(loader);
const designPrompts = createDesignPrompts(loader, prompts);
const MIN = 60_000;

/** A scripted interviewer that records the prompt id it was opened with and every message. */
function scriptedInterviewer(replies: (string | AiFailure)[]) {
  const log = { sent: [] as string[], promptIds: [] as string[] };
  return {
    log,
    openConversation(request: { promptId: string }): LlmConversation {
      log.promptIds.push(request.promptId);
      return {
        async *send(message: string) {
          log.sent.push(message);
          const reply = replies.shift();
          if (reply === undefined) throw new AiFailure('crashed', 'fake', 'no reply scripted');
          if (reply instanceof AiFailure) throw reply;
          yield* reply.match(/\S+\s*/g) ?? [];
        },
        close: async () => undefined,
      };
    },
  };
}

const setup: PracticeSetup = { type: 'system-design', level: 'staff', persona: 'staff-engineer', pushback: 'medium', source: { kind: 'random' }, length: { kind: 'minutes', minutes: 45 }, feedback: 'end' };

const client = [
  { id: 'c', type: 'rectangle', x: 0, y: 0, width: 160, height: 80, boundElements: [{ id: 'ct', type: 'text' }] },
  { id: 'ct', type: 'text', x: 10, y: 10, width: 50, height: 20, text: 'Client', containerId: 'c' },
  { id: 'gone', type: 'rectangle', x: 0, y: 300, width: 10, height: 10, isDeleted: true },
];

async function designSession(replies: (string | AiFailure)[]) {
  const dir = await tempDir();
  await mkdir(join(dir, 'library'));
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir: join(dir, 'library') });
  const store = createSessionStore(content);
  const clock = { now: Date.UTC(2026, 11, 22, 9, 0) };
  const { id, file } = await store.allocate(new Date(clock.now), 'system-design', 'staff-engineer');
  const interviewer = scriptedInterviewer(replies);
  const design = createDesignRound({ id, length: setup.length, state: createDesignState({ length: setup.length }), prompts: designPrompts, store, now: () => clock.now });
  const live = createLiveSession(
    {
      id, file, setup, labels: { type: 'System design', level: 'Staff', persona: 'Staff engineer' }, ai: { provider: 'fake', model: 'm', effort: 'low' },
      questions: [{ id: 'design-url-shortener', title: 'Design a URL shortener', text: 'Design a URL shortener.', followUps: [] }], system: 'SYSTEM', startedAt: clock.now,
    },
    { interviewer, prompts, store, now: () => clock.now, round: design.round },
  );
  await live.persist();
  const record = async () => {
    const read = readSessionText(await readFile(file, 'utf8'), file);
    if (!read.ok) throw new Error(read.issue.message);
    return read.record;
  };
  const saveDesign = (request: DesignSaveRequest) => live.update(() => design.save(request));
  return { live, saveDesign, interviewer, clock, file, record, store, id, folder: join(dir, 'library', 'sessions', id) };
}

async function turn(live: ReturnType<typeof createLiveSession>, answer?: string): Promise<TurnEvent | undefined> {
  let last: TurnEvent | undefined;
  for await (const event of await live.startTurn(answer)) last = event;
  return last;
}

describe('a system design session', () => {
  it('opens on the system design prompt with the question and the first phase', async () => {
    const { live, interviewer, record } = await designSession(['Hi. Design a URL shortener; start with requirements.']);
    await turn(live);
    expect(interviewer.log.promptIds).toEqual(['interviewer/system-design']);
    expect(interviewer.log.sent[0]).toContain('Design a URL shortener.');
    expect(interviewer.log.sent[0]).toContain('Requirements (about 5:00)');
    expect((await record()).frontMatter.design).toMatchObject({ phase: 'requirements', timeline: [{ phase: 'requirements', at_ms: 0 }] });
  });

  it('saves the scene without deleted elements, the notes and the diagram text', async () => {
    const { live, saveDesign, folder, record } = await designSession([]);
    const saved = await saveDesign({ scene: { elements: client }, notes: '- 100M/day' });
    expect(saved.diagram).toBe('Components: Client');
    const file = JSON.parse(await readFile(join(folder, 'diagram.excalidraw'), 'utf8'));
    expect(file).toMatchObject({ type: 'excalidraw', version: 2, files: {} });
    expect(file.elements.map((e: { id: string }) => e.id)).toEqual(['c', 'ct']);
    expect(await readFile(join(folder, 'notes.md'), 'utf8')).toBe('- 100M/day');
    expect((await record()).frontMatter.design?.diagram).toBe('Components: Client');
    expect(live.view().design).toMatchObject({ diagram: 'Components: Client', notes: '- 100M/day' });
  });

  it('sends the diagram and notes with the first answer after a change and not again', async () => {
    const { saveDesign, live, interviewer } = await designSession(['Q?', '[[FOLLOW_UP]] Who uses it?', '[[FOLLOW_UP]] How many?']);
    await turn(live);
    await saveDesign({ scene: { elements: client }, notes: 'Shorten and redirect.' });
    await turn(live, 'Users shorten links.');
    await turn(live, 'About 100M redirects a day.');
    expect(interviewer.log.sent[1]).toContain('Components: Client');
    expect(interviewer.log.sent[1]).toContain('Shorten and redirect.');
    expect(interviewer.log.sent[2]).not.toContain('<diagram>');
    expect(interviewer.log.sent[2]).not.toContain('<notes>');
  });

  it('records every reply as a follow-up of the one question, keeping the follow-up count at zero', async () => {
    const { live, record } = await designSession(['Q?', '[[FOLLOW_UP]] A?', '[[FOLLOW_UP]] B?', 'C?']);
    await turn(live);
    for (const answer of ['1', '2', '3']) await turn(live, answer);
    const view = live.view();
    expect(view.followUpsAsked).toBe(0);
    expect(view.questionNumber).toBe(1);
    expect((await record()).entries.filter((e) => e.speaker === 'interviewer').map((e) => e.kind)).toEqual(['question', 'follow-up', 'follow-up', 'follow-up']);
  });

  it('snapshots the diagram text at the answers where it changed', async () => {
    const { saveDesign, live, record } = await designSession(['Q?', '[[FOLLOW_UP]] A?', '[[FOLLOW_UP]] B?']);
    await turn(live);
    await saveDesign({ scene: { elements: client } });
    await turn(live, 'one');
    await turn(live, 'two');
    expect((await record()).frontMatter.design?.snapshots).toEqual([{ answer: 1, diagram: 'Components: Client' }]);
  });

  it('gives a restarted conversation the whole board again', async () => {
    const { saveDesign, live, interviewer } = await designSession(['Q?', new AiFailure('timeout', 'fake', 'slow'), '[[FOLLOW_UP]] Again?']);
    await turn(live);
    await saveDesign({ scene: { elements: client } });
    expect((await turn(live, 'answer'))?.type).toBe('failure');
    await turn(live);
    expect(interviewer.log.sent.at(-1)).toContain('interrupted');
    expect(interviewer.log.sent.at(-1)).toContain('Components: Client');
  });

  it('refuses board saves and phase changes once the session ended', async () => {
    const { saveDesign, live } = await designSession([]);
    await live.end();
    await expect(saveDesign({ notes: 'late' })).rejects.toMatchObject({ code: 'session_ended' });
    await expect(live.setPhase('estimates')).rejects.toMatchObject({ code: 'session_ended' });
  });
});

describe('phases in a system design session', () => {
  it('records a phase change at the elapsed time, pauses excluded', async () => {
    const { live, clock, record } = await designSession(['Q?']);
    await turn(live);
    clock.now += 2 * MIN;
    await live.pause();
    clock.now += 10 * MIN;
    await live.resume();
    clock.now += MIN;
    const view = await live.setPhase('estimates');
    expect(view.design?.phase).toBe('estimates');
    expect((await record()).frontMatter.design?.timeline.at(-1)).toEqual({ phase: 'estimates', at_ms: 3 * MIN });
  });

  it('turns [[NEXT_PHASE]] into a suggestion that the next answer clears', async () => {
    const { live } = await designSession(['Q?', '[[NEXT_PHASE]] Shall we estimate?', '[[FOLLOW_UP]] OK.']);
    await turn(live);
    await turn(live, 'Requirements done.');
    expect(live.view().design?.suggested).toBe('estimates');
    expect(live.view().transcript.at(-1)?.text).toBe('Shall we estimate?');
    await turn(live, 'Let us keep going.');
    expect(live.view().design?.suggested).toBeNull();
  });

  it('steers on when the phase is over its time', async () => {
    const { live, clock, interviewer } = await designSession(['Q?', '[[NEXT_PHASE]] Move on?']);
    await turn(live);
    clock.now += 6 * MIN;
    await turn(live, 'Still on requirements.');
    expect(interviewer.log.sent[1]).toContain('Requirements is over its time');
  });

  it('closes only on [[END]] in Wrap-up', async () => {
    const { live } = await designSession(['Q?', '[[END]] Thanks!', '[[END]] Thanks, that is all.']);
    await turn(live);
    await turn(live, 'answer');
    expect(live.view().status).toBe('active');
    await live.setPhase('wrap-up');
    await turn(live, 'trade-offs');
    expect(live.view()).toMatchObject({ status: 'completed', phase: 'done' });
  });

  it('closes when the time is up', async () => {
    const { live, clock, interviewer } = await designSession(['Q?', 'Thank you, we are out of time.']);
    await turn(live);
    clock.now += 46 * MIN;
    await turn(live, 'late answer');
    expect(interviewer.log.sent[1]).toContain('The time for this interview is up.');
    expect(live.view().status).toBe('completed');
  });
});

import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiErrorSchema, CoachEventSchema, CoachHomeSchema, ContextSummarySchema, ConversationViewSchema, PlanViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { SOLVED, soloMd, writeSessions } from '../history/testing.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-22T10:00:00.000Z');
const SESSION = '2026-12-09-behavioral-hiring-manager';
const FIXTURE = fileURLToPath(new URL(`../../../../e2e/fixtures/library/sessions/${SESSION}`, import.meta.url));
const ITEM = { layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: 'mon', category: 'behavioral', question: null, collection: null, round: null, condition: null, reason: 'Why.' };
const PLANNER = { note: 'Start.', foundation: 'Core.', overlays: [], weeks: [{ week: 1, theme: 'One', items: [{ ...ITEM, title: 'Drill' }] }], readiness: [] };
const INPUT = { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 2, weeklyHours: 3, days: ['mon', 'thu'], roles: [], selfRatings: {} };
const BLOCK = { summary: 'Practice the result', changes: [{ op: 'add', week: 1, title: 'Retell it with the result', kind: 'drill', minutes: 30, layer: 'foundation', category: 'behavioral', day: 'thu' }] };
const OFF = { plan: false, roles: null, sessions: false, inbox: false, stories: false };

const SCRIPT: FakeScript = {
  complete: { 'planner/system': PLANNER },
  conversation: {
    'coach/ask': [{ cases: [{ when: 'break', reply: { fail: 'timeout', text: 'Half an ' } }, { when: '', reply: 'Start with your stories. Then mocks.' }] }],
    'coach/debrief': [
      `You never said what changed. Add a drill.\n<plan-change>\n${JSON.stringify(BLOCK)}\n</plan-change>`,
      '<plan-change>{"summary": "x", "changes": []}</plan-change>',
    ],
  },
};

async function setup() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  await cp(FIXTURE, join(libraryDir, 'sessions', SESSION), { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const events = async (response: Response) => (await response.text()).trim().split('\n').map((l) => CoachEventSchema.parse(JSON.parse(l)));
  const sent = () => ai.fake!.calls.filter((c) => c.kind === 'send').map((c) => c.prompt ?? '');
  return { send, events, sent, libraryDir };
}

const errorOf = async (response: Response) => ApiErrorSchema.parse(await response.json()).error;
const ask = (message: string, sources: unknown = OFF) => ({ mode: 'ask', subject: null, sources, message });

describe('coach routes', () => {
  it('leaves solo coding attempts out of the sessions to debrief (036)', async () => {
    const { send, libraryDir } = await setup();
    await writeSessions(libraryDir, { 'solo-1/session.md': soloMd({ id: 'solo-1', solo: { solved: SOLVED } }) });
    const home = CoachHomeSchema.parse(await (await send('GET', '/coach')).json());
    expect(home.sessions.map((s) => s.id)).toEqual([SESSION]);
  });

  it('starts an ask conversation, streams the reply and saves it as a file', async () => {
    const { send, events, sent, libraryDir } = await setup();
    const list = await events(await send('POST', '/coach/conversations', ask('How should I spend this week?')));
    expect(list.map((e) => e.type)).toEqual(['conversation', 'text', 'text', 'text', 'text', 'text', 'text', 'done']);
    expect(list.filter((e) => e.type === 'text').map((e) => e.text).join('')).toBe('Start with your stories. Then mocks.');
    const done = list.at(-1)!;
    if (done.type !== 'done') throw new Error('no done');
    expect(done.conversation).toMatchObject({ id: '2026-12-22-ask-how-should-i-spend-this-week', title: 'How should I spend this week?', busy: false, canRetry: false });
    expect(done.conversation.messages.map((m) => [m.who, m.text])).toEqual([['you', 'How should I spend this week?'], ['coach', 'Start with your stories. Then mocks.']]);
    expect(sent()).toEqual(['How should I spend this week?']);
    const file = await readFile(join(libraryDir, 'coach', '2026-12-22-ask-how-should-i-spend-this-week.md'), 'utf8');
    expect(file).toContain('## You · 2026-12-22T10:00:00.000Z\n\nHow should I spend this week?');
    const home = CoachHomeSchema.parse(await (await send('GET', '/coach')).json());
    expect(home.conversations.map((c) => c.id)).toEqual(['2026-12-22-ask-how-should-i-spend-this-week']);
    expect(home).toMatchObject({ library: true, hasPlan: false, coach: { provider: 'fake' } });
  });

  it('sends context only when it changed, and replays the transcript after a restart', async () => {
    const first = await setup();
    await first.send('POST', '/plan', INPUT);
    const started = await first.events(await first.send('POST', '/coach/conversations', ask('Hi', { ...OFF, plan: true })));
    const id = (started[0] as { conversation: { id: string } }).conversation.id;
    await first.events(await first.send('POST', `/coach/conversations/${id}/messages`, { message: 'And then?', sources: { ...OFF, plan: true } }));
    const prompts = first.sent();
    expect(prompts[0]).toMatch(/^<context>\n## Prep plan\nToday: 2026-12-22\./);
    expect(prompts[1]).toBe('And then?');
    const summary = ContextSummarySchema.parse(await (await first.send('POST', '/coach/context', { mode: 'ask', subject: null, sources: { ...OFF, plan: true }, conversation: id })).json());
    expect(summary).toMatchObject({ unchanged: true, ai: { provider: 'fake' } });
    expect(summary.line).toMatch(/^Sent with your next message: prep plan \(week 1 of 2, /);
    await first.events(await first.send('POST', `/coach/conversations/${id}/messages`, { message: 'Off now', sources: OFF }));
    expect(first.sent()[2]).toBe('<context>\nThe candidate shares no context now: no plan, roles, sessions or inbox items.\n</context>\n\nOff now');
  });

  it('keeps your message and offers Try again after a failure mid-reply', async () => {
    const { send, events, sent } = await setup();
    const list = await events(await send('POST', '/coach/conversations', ask('Hello')));
    const id = (list[0] as { conversation: { id: string } }).conversation.id;
    const failed = await events(await send('POST', `/coach/conversations/${id}/messages`, { message: 'please break', sources: OFF }));
    expect(failed.map((e) => e.type)).toEqual(['conversation', 'text', 'text', 'failed']);
    const last = failed.at(-1)!;
    if (last.type !== 'failed') throw new Error('no failure');
    expect(last.failure.kind).toBe('timeout');
    expect(last.conversation.messages.map((m) => m.text)).toEqual(['Hello', 'Start with your stories. Then mocks.', 'please break']);
    expect(last.conversation.canRetry).toBe(true);
    // The retry opens a new conversation and replays the transcript before your message.
    const retried = await events(await send('POST', `/coach/conversations/${id}/retry`));
    expect(retried.at(-1)!.type).toBe('failed');
    expect(sent().at(-1)).toContain('Candidate: Hello\n\nCoach: Start with your stories. Then mocks.');
    expect((await errorOf(await send('POST', `/coach/conversations/${id}/messages`, { message: '', sources: OFF }))).code).toBe('validation_failed');
  });

  it('debriefs a session, previews the proposal, applies it once and undoes it', async () => {
    const { send, events, sent } = await setup();
    await send('POST', '/plan', INPUT);
    const missing = await send('POST', '/coach/conversations', { mode: 'debrief', subject: null, sources: OFF, message: 'Go' });
    expect((await errorOf(missing)).fields).toEqual([{ field: 'subject', message: 'Pick the session to debrief.' }]);
    const list = await events(await send('POST', '/coach/conversations', { mode: 'debrief', subject: { kind: 'session', id: SESSION }, sources: OFF, message: 'How did I do?' }));
    expect(list.filter((e) => e.type === 'text').map((e) => e.text).join('')).toBe('You never said what changed. Add a drill.\n');
    expect(sent()[0]).toContain('## The session to debrief\nSession 2026-12-09-behavioral-hiring-manager');
    const done = list.at(-1)!;
    if (done.type !== 'done') throw new Error('no done');
    const { id, proposals, subject } = done.conversation;
    expect(subject).toMatchObject({ kind: 'session', id: SESSION, missing: false });
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({ id: 'c1', message: 1, state: 'pending', summary: 'Practice the result', preview: { label: 'The coach’s change', summary: 'Practice the result' } });
    const basis = proposals[0]!.preview!.basis;
    expect((await errorOf(await send('POST', `/coach/conversations/${id}/proposals/c1/apply`, { basis: '0000000000000000' }))).code).toBe('stale');
    const applied = ConversationViewSchema.parse(await (await send('POST', `/coach/conversations/${id}/proposals/c1/apply`, { basis })).json());
    expect(applied.proposals[0]).toMatchObject({ state: 'applied', change: expect.stringMatching(/^p\d+$/) });
    expect((await errorOf(await send('POST', `/coach/conversations/${id}/proposals/c1/apply`, { basis }))).code).toBe('not_pending');
    const plan = PlanViewSchema.parse(await (await send('GET', '/plan')).json());
    expect(plan.plan!.weeks[0]!.items.map((i) => i.title)).toEqual(['Drill', 'Retell it with the result']);
    expect(plan.changes[0]).toMatchObject({ id: applied.proposals[0]!.change, source: 'coach', summary: 'Coach: Practice the result (1 added)' });
    const undone = ConversationViewSchema.parse(await (await send('POST', `/coach/conversations/${id}/proposals/c1/undo`)).json());
    expect(undone.proposals[0]!.state).toBe('undone');
    expect(PlanViewSchema.parse(await (await send('GET', '/plan')).json()).plan!.weeks[0]!.items.map((i) => i.title)).toEqual(['Drill']);
    // A malformed block is shown as unreadable, never applied.
    const bad = await events(await send('POST', `/coach/conversations/${id}/messages`, { message: 'More?', sources: OFF }));
    const end = bad.at(-1)!;
    if (end.type !== 'done') throw new Error('no done');
    expect(end.conversation.proposals[1]).toMatchObject({ id: 'c2', state: 'invalid', problem: 'The coach suggested a plan change, but it could not be read.' });
    expect(end.conversation.messages.at(-1)!.text).toBe('');
  });

  it('dismisses a proposal, deletes a conversation and names a broken file', async () => {
    const { send, events, libraryDir } = await setup();
    await send('POST', '/plan', INPUT);
    const list = await events(await send('POST', '/coach/conversations', { mode: 'debrief', subject: { kind: 'session', id: SESSION }, sources: OFF, message: 'Debrief' }));
    const id = (list[0] as { conversation: { id: string } }).conversation.id;
    const dismissed = ConversationViewSchema.parse(await (await send('POST', `/coach/conversations/${id}/proposals/c1/dismiss`)).json());
    expect(dismissed.proposals[0]!.state).toBe('dismissed');
    expect(await (await send('DELETE', `/coach/conversations/${id}`)).json()).toEqual({ deleted: id });
    expect(await readdir(join(libraryDir, 'coach'))).toEqual([]);
    expect((await send('GET', `/coach/conversations/${id}`)).status).toBe(404);
    await writeFile(join(libraryDir, 'coach', '2026-12-20-ask-broken.md'), '---\nmode: shout\n---\n');
    await mkdir(join(libraryDir, 'coach', 'notes.md'));
    expect((await send('GET', '/today')).status).toBe(200);
    const home = CoachHomeSchema.parse(await (await send('GET', '/coach')).json());
    expect(home.conversations[0]).toMatchObject({ id: '2026-12-20-ask-broken', issue: { field: 'mode' } });
    const broken = await send('GET', '/coach/conversations/2026-12-20-ask-broken');
    expect(broken.status).toBe(422);
    expect((await errorOf(broken)).code).toBe('invalid_file');
  });
});

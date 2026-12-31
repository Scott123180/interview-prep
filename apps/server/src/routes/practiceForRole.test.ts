import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, RoleDetailSchema, type SessionView, SessionViewSchema, type TimelineEvent, TurnEventSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

// Practice for a role (011): role resolution, the role context sent to the interviewer, theme
// ordering, the session file's role and round, and the practiced timeline event.

const tempDir = useTempDir();
const NOW = Date.UTC(2026, 11, 21, 9, 30);
const JD = 'Lead 2 teams. You own incident response and on-call health. Private salary band: 200k.';
const SCRIPT: FakeScript = {
  conversation: { 'interviewer/system': ['Hello. Tell me about an incident.', '[[END]] Thanks, bye.'] },
  complete: { 'extraction/themes-system': { themes: [{ name: 'Incidents', keywords: ['incident'], quote: 'incident response' }] } },
};

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/c2.md': questionMd({ id: 'c2', title: 'Outage', tags: ['incident'] }, 'Tell me about an outage you led.'),
    'personas/hiring-manager.md': markdown({ name: 'Hiring manager', kind: 'interviewer', pushback: 'medium' }, 'Owns the hire.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => NOW, random: () => 0 }, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body) });
  const role = RoleDetailSchema.parse(await (await send('POST', '/roles', {
    company: 'Northwind', title: 'Senior EM', track: 'em', levelName: 'M2', jobDescription: JD, notes: 'Referred by A. Chen.',
    contacts: [{ name: 'J. Okafor', relation: 'Recruiter' }], rounds: [{ name: 'Onsite: behavioral', date: '2027-01-14' }],
  })).json()).role;
  const timeline = async (): Promise<TimelineEvent[]> =>
    (await readFile(join(libraryDir, 'roles', role.slug, 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
  return { send, ai, role, libraryDir, timeline };
}

const setup = (role?: unknown) => ({
  type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium',
  source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end', ...(role ? { role } : {}),
});

type Send = Awaited<ReturnType<typeof setupApp>>['send'];
async function start(send: Send, body: unknown): Promise<SessionView> {
  const res = await send('POST', '/sessions', body);
  expect(res.status).toBe(201);
  return SessionViewSchema.parse(await res.json());
}
const turn = async (send: Send, id: string, answer?: string) =>
  (await (await send('POST', `/sessions/${id}/turns`, answer === undefined ? {} : { answer })).text()).trim().split('\n').map((l) => TurnEventSchema.parse(JSON.parse(l)));

describe('POST /api/sessions for a role', () => {
  it('records the role and round in the session file and the view', async () => {
    const { send, role } = await setupApp();
    const view = await start(send, setup({ slug: role.slug, round: 'Onsite: behavioral' }));
    expect(view.setup.role).toEqual({ slug: role.slug, round: 'Onsite: behavioral' });
    expect(view.labels.role).toBe('Northwind');
    const text = await readFile(view.file, 'utf8');
    expect(text).toContain(`role: ${role.slug}`);
    expect(text).toContain('round: "Onsite: behavioral"');
  });

  it('refuses a missing, archived or closed role and an unknown round, naming the role field', async () => {
    const { send, role } = await setupApp();
    const refused = async (body: unknown) => {
      const res = await send('POST', '/sessions', body);
      expect(res.status).toBe(422);
      return ApiErrorSchema.parse(await res.json()).error;
    };
    expect(await refused(setup({ slug: 'nobody-here' }))).toMatchObject({ fields: [{ field: 'role' }], message: expect.stringMatching(/no role/) });
    expect(await refused(setup({ slug: role.slug, round: 'Final' }))).toMatchObject({ fields: [{ field: 'role' }], message: expect.stringMatching(/not a round/) });
    await send('PUT', `/roles/${role.slug}/stage`, { stage: 'closed' });
    expect(await refused(setup({ slug: role.slug }))).toMatchObject({ fields: [{ field: 'role' }], message: expect.stringMatching(/closed/) });
    await send('PUT', `/roles/${role.slug}/stage`, { stage: 'interviewing' });
    await send('PUT', `/roles/${role.slug}/archived`, { archived: true });
    expect(await refused(setup({ slug: role.slug }))).toMatchObject({ fields: [{ field: 'role' }], message: expect.stringMatching(/archived/) });
  });

  it('reads the role and round back from the file after a restart', async () => {
    const { send, role } = await setupApp();
    const view = await start(send, setup({ slug: role.slug, round: 'Onsite: behavioral' }));
    await send('POST', `/sessions/${view.id}/end`);
    const again = SessionViewSchema.parse(await (await send('GET', `/sessions/${view.id}`)).json());
    expect(again.setup.role).toEqual({ slug: role.slug, round: 'Onsite: behavioral' });
  });
});

describe('the interviewer for a role', () => {
  it('is told the company, title, levels, confirmed themes and round, and nothing else from the role', async () => {
    const { send, ai, role } = await setupApp();
    await send('POST', `/roles/${role.slug}/themes/extract`);
    await send('PUT', `/roles/${role.slug}/themes`, { themes: [{ name: 'Incidents', keywords: ['incident', 'on-call'], quote: 'incident response' }] });
    const view = await start(send, setup({ slug: role.slug, round: 'Onsite: behavioral' }));
    await turn(send, view.id);
    const system = ai.fake!.calls.find((c) => c.kind === 'conversation')!.system!;
    for (const part of ['Company: Northwind', 'Job title: Senior EM', "The company's level name: M2", 'Level on the app\'s scale: Senior EM', 'Round: Onsite: behavioral', '- Incidents (incident, on-call)']) expect(system).toContain(part);
    for (const secret of ['salary', 'A. Chen', 'Okafor']) expect(system).not.toContain(secret);
  });

  it('gets no themes while they are only suggested, and no role block for general practice', async () => {
    const { send, ai, role } = await setupApp();
    await send('POST', `/roles/${role.slug}/themes/extract`);
    const roleView = await start(send, setup({ slug: role.slug }));
    await turn(send, roleView.id);
    const general = await start(send, setup());
    await turn(send, general.id);
    const [forRole, generic] = ai.fake!.calls.filter((c) => c.kind === 'conversation').map((c) => c.system!);
    expect(forRole).toContain('(no confirmed themes)');
    expect(forRole).not.toContain('- Incidents');
    expect(generic).not.toContain('## The role');
  });
});

describe('question order for a role', () => {
  it('asks the question matching a confirmed theme first, even when it was practiced and the other was not', async () => {
    const { send, role } = await setupApp();
    const first = await start(send, { ...setup(), source: { kind: 'question', question: 'c2' } });
    await turn(send, first.id);
    await send('PUT', `/roles/${role.slug}/themes`, { themes: [{ name: 'Incidents', keywords: ['incident'] }] });
    const view = await start(send, setup({ slug: role.slug }));
    const events = await turn(send, view.id);
    expect(events.at(-1)).toMatchObject({ type: 'done', session: { questions: [{ id: 'c2' }] } });
  });
});

describe('the role timeline when a role session ends', () => {
  it('adds a practiced event after an answer, and none when nothing was answered', async () => {
    const { send, role, timeline } = await setupApp();
    const empty = await start(send, setup({ slug: role.slug }));
    await send('POST', `/sessions/${empty.id}/end`);
    expect((await timeline()).some((e) => e.kind === 'practiced')).toBe(false);
    const view = await start(send, setup({ slug: role.slug, round: 'Onsite: behavioral' }));
    await turn(send, view.id);
    await turn(send, view.id, 'I led the incident call.');
    expect((await timeline()).at(-1)).toEqual({ at: '2026-12-21T09:30:00.000Z', kind: 'practiced', session: view.id, mock: 'Behavioral', round: 'Onsite: behavioral' });
  });

  it('adds no practiced event when only the small talk was answered (028)', async () => {
    const { send, role, timeline } = await setupApp();
    const view = await start(send, { ...setup({ slug: role.slug }), smallTalk: true });
    await turn(send, view.id);
    await turn(send, view.id, 'Good, thanks. How are you?');

    await send('POST', `/sessions/${view.id}/end`);

    expect((await timeline()).some((e) => e.kind === 'practiced')).toBe(false);
  });

  it('still ends the session when the timeline cannot be written', async () => {
    const { send, role, libraryDir } = await setupApp();
    const view = await start(send, setup({ slug: role.slug }));
    await turn(send, view.id);
    await rm(join(libraryDir, 'roles', role.slug), { recursive: true });
    const events = await turn(send, view.id, 'I led the incident call.');
    expect(events.at(-1)).toMatchObject({ type: 'done', session: { status: 'completed' } });
  });
});

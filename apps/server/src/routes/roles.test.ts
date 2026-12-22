import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, RoleDetailSchema, RoleListSchema, type TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');
const ANSWER = { level: 'senior_em', confidence: 'high', rationale: 'Two teams is Senior EM scope.', evidence: [{ source: 'job_description', text: 'Lead 2 teams' }] };
const NEW_ROLE = { company: 'Northwind Robotics', title: 'Senior EM', track: 'em', levelName: 'M2', jobDescription: 'Lead 2 teams.' };

async function setup(options: { library?: boolean; calibration?: unknown } = {}) {
  const dir = await tempDir();
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({
    env: { AI_PROVIDER: 'fake' },
    personalFile: join(dir, 'ai.yaml'),
    fakeScript: { complete: { 'calibration/system': options.calibration ?? ANSWER, 'extraction/themes-system': { themes: [{ name: 'Team scale', keywords: ['teams'], quote: 'Lead 2 teams' }] } } },
  });
  const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const folder = (slug: string) => join(libraryDir!, 'roles', slug);
  const timeline = async (slug: string): Promise<TimelineEvent[]> =>
    (await readFile(join(folder(slug), 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
  const roleYaml = (slug: string) => readFile(join(folder(slug), 'role.yaml'), 'utf8');
  async function create(input: Record<string, unknown> = NEW_ROLE) {
    const response = await send('POST', '/roles', input);
    return RoleDetailSchema.parse(await response.json());
  }
  return { send, folder, timeline, roleYaml, create, libraryDir, ai };
}

const errorOf = async (response: Response) => ApiErrorSchema.parse(await response.json()).error;

describe('POST /api/roles and GET /api/roles', () => {
  it('creates the role files, a created event, and lists the role', async () => {
    const { send, timeline, roleYaml } = await setup();
    const response = await send('POST', '/roles', NEW_ROLE);
    expect(response.status).toBe(201);
    const detail = RoleDetailSchema.parse(await response.json());
    expect(detail.role).toMatchObject({ slug: 'northwind-robotics-senior-em', company: 'Northwind Robotics', stage: 'researching', levelName: 'M2', created: '2026-12-21T10:00:00.000Z' });
    expect(detail.track.levels.map((l) => l.id)).toEqual(['em', 'senior_em', 'director', 'sr_director']);
    expect(detail.calibration).toEqual({ provider: 'fake', model: 'claude-opus-5-5', effort: 'medium' });
    expect(await roleYaml('northwind-robotics-senior-em')).toContain('level_name: M2');
    expect(await timeline('northwind-robotics-senior-em')).toEqual([{ at: '2026-12-21T10:00:00.000Z', kind: 'created', stage: 'researching' }]);
    const list = RoleListSchema.parse(await (await send('GET', '/roles')).json());
    expect(list).toMatchObject({ library: true, issues: [], roles: [{ slug: 'northwind-robotics-senior-em', stage: 'researching', level: null, pending: false }] });
  });

  it('numbers the slug of a second role with the same company and title', async () => {
    const { create } = await setup();
    await create();
    expect((await create()).role.slug).toBe('northwind-robotics-senior-em-2');
  });

  it('refuses missing required fields with field errors and writes nothing', async () => {
    const { send, libraryDir } = await setup();
    const response = await send('POST', '/roles', { company: '', title: 'EM' });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).fields?.map((f) => f.field)).toContain('company');
    await expect(readFile(join(libraryDir!, 'roles'), 'utf8')).rejects.toThrow();
  });

  it('refuses writes without a library folder and lists nothing', async () => {
    const { send } = await setup({ library: false });
    const response = await send('POST', '/roles', NEW_ROLE);
    expect(response.status).toBe(409);
    expect((await errorOf(response)).code).toBe('no_library');
    expect(RoleListSchema.parse(await (await send('GET', '/roles')).json())).toEqual({ roles: [], issues: [], library: false });
  });

  it('answers 404 for an unknown or malformed slug', async () => {
    const { send } = await setup();
    expect((await send('GET', '/roles/nobody-here')).status).toBe(404);
    expect((await send('GET', '/roles/..%2Fsecrets')).status).toBe(404);
  });
});

describe('PUT /api/roles/:slug/stage', () => {
  it('writes the stage and appends a stage event, once', async () => {
    const { send, create, timeline, roleYaml } = await setup();
    const { role } = await create();
    const response = await send('PUT', `/roles/${role.slug}/stage`, { stage: 'applied' });
    expect(RoleDetailSchema.parse(await response.json()).role.stage).toBe('applied');
    expect(await roleYaml(role.slug)).toContain('stage: applied');
    await send('PUT', `/roles/${role.slug}/stage`, { stage: 'applied' });
    expect((await timeline(role.slug)).map((e) => e.kind)).toEqual(['created', 'stage']);
    expect((await timeline(role.slug))[1]).toMatchObject({ from: 'researching', to: 'applied' });
  });

  it('refuses an unknown stage', async () => {
    const { send, create } = await setup();
    const { role } = await create();
    expect((await send('PUT', `/roles/${role.slug}/stage`, { stage: 'onsite' })).status).toBe(422);
  });

  it('starts from the file on disk, keeping a hand edit made after the last read', async () => {
    const { send, create, folder, roleYaml } = await setup();
    const { role } = await create();
    const file = join(folder(role.slug), 'role.yaml');
    await writeFile(file, (await readFile(file, 'utf8')).replace('company: Northwind Robotics', 'company: Northwind Robotics Inc'));
    await send('PUT', `/roles/${role.slug}/stage`, { stage: 'screening' });
    expect(await roleYaml(role.slug)).toContain('company: Northwind Robotics Inc');
  });
});

describe('POST /api/roles/:slug/notes and the timeline', () => {
  it('appends a trimmed note and returns events oldest first', async () => {
    const { send, create } = await setup();
    const { role } = await create();
    const detail = RoleDetailSchema.parse(await (await send('POST', `/roles/${role.slug}/notes`, { text: '  HM call went well  ' })).json());
    expect(detail.timeline.map((e) => e.kind)).toEqual(['created', 'note']);
    expect(detail.timeline[1]).toMatchObject({ text: 'HM call went well' });
  });

  it('starts a new line when a hand edit left the timeline without a final newline', async () => {
    const { send, create, folder, timeline } = await setup();
    const { role } = await create();
    await appendFile(join(folder(role.slug), 'timeline.jsonl'), '{"at":"2026-12-21T09:00:00.000Z","kind":"note","text":"By hand"}', 'utf8');
    const detail = RoleDetailSchema.parse(await (await send('POST', `/roles/${role.slug}/notes`, { text: 'From the app' })).json());
    expect(detail.timelineIssues).toEqual([]);
    expect((await timeline(role.slug)).map((e) => e.kind === 'note' && e.text)).toEqual([false, 'By hand', 'From the app']);
  });

  it('refuses a blank or over-long note', async () => {
    const { send, create } = await setup();
    const { role } = await create();
    expect((await send('POST', `/roles/${role.slug}/notes`, { text: '   ' })).status).toBe(422);
    expect((await send('POST', `/roles/${role.slug}/notes`, { text: 'x'.repeat(2001) })).status).toBe(422);
  });
});

describe('level calibration', () => {
  it('stores a suggestion with its evidence and a level-suggested event', async () => {
    const { send, create, timeline, ai } = await setup();
    const { role } = await create();
    const detail = RoleDetailSchema.parse(await (await send('POST', `/roles/${role.slug}/level/suggest`)).json());
    expect(detail.role.level).toMatchObject({ id: 'senior_em', status: 'suggested', setBy: 'ai', confidence: 'high', evidence: ANSWER.evidence, forLevelName: 'M2' });
    expect(detail.stale).toBe(false);
    expect((await timeline(role.slug)).at(-1)).toMatchObject({ kind: 'level-suggested', level: 'senior_em', confidence: 'high' });
    expect(ai.fake!.calls.filter((c) => c.kind === 'complete')).toHaveLength(1);
    expect(ai.fake!.calls[0]!.prompt).toContain('Lead 2 teams.');
  });

  it('puts a new suggestion beside a confirmed level', async () => {
    const { send, create } = await setup();
    const { role } = await create();
    await send('PUT', `/roles/${role.slug}/level`, { level: 'em' });
    const detail = RoleDetailSchema.parse(await (await send('POST', `/roles/${role.slug}/level/suggest`)).json());
    expect(detail.role.level).toMatchObject({ id: 'em', status: 'confirmed' });
    expect(detail.role.suggestion).toMatchObject({ id: 'senior_em' });
  });

  it('answers 502 with the plain failure message and changes nothing when the AI fails', async () => {
    const { send, create, timeline, roleYaml } = await setup({ calibration: { fail: 'not_signed_in' } });
    const { role } = await create();
    const before = await roleYaml(role.slug);
    const response = await send('POST', `/roles/${role.slug}/level/suggest`);
    expect(response.status).toBe(502);
    expect(await errorOf(response)).toMatchObject({ code: 'ai_failed', message: expect.stringContaining("isn't signed in") });
    expect(await roleYaml(role.slug)).toBe(before);
    expect((await timeline(role.slug)).map((e) => e.kind)).toEqual(['created']);
  });

  it('confirms the suggested level as the AI set it, or your own choice', async () => {
    const { send, create, timeline } = await setup();
    const { role } = await create();
    await send('POST', `/roles/${role.slug}/level/suggest`);
    const same = RoleDetailSchema.parse(await (await send('PUT', `/roles/${role.slug}/level`, { level: 'senior_em' })).json());
    expect(same.role.level).toMatchObject({ id: 'senior_em', status: 'confirmed', setBy: 'ai', confirmedAt: '2026-12-21T10:00:00.000Z' });
    await send('POST', `/roles/${role.slug}/level/suggest`);
    const other = RoleDetailSchema.parse(await (await send('PUT', `/roles/${role.slug}/level`, { level: 'director' })).json());
    expect(other.role.level).toMatchObject({ id: 'director', setBy: 'you' });
    expect((await timeline(role.slug)).filter((e) => e.kind === 'level-confirmed').map((e) => 'by' in e && e.by)).toEqual(['ai', 'you']);
  });

  it('refuses a level that is not on the role track', async () => {
    const { send, create } = await setup();
    const { role } = await create();
    const response = await send('PUT', `/roles/${role.slug}/level`, { level: 'staff' });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).fields).toEqual([{ field: 'level', message: expect.stringContaining('Engineering manager') }]);
  });
});

describe('PUT /api/roles/:slug and archiving', () => {
  it('rewrites the details, keeps the slug and level, and lists the edited fields', async () => {
    const { send, create, timeline } = await setup();
    const { role } = await create();
    await send('PUT', `/roles/${role.slug}/level`, { level: 'senior_em' });
    const response = await send('PUT', `/roles/${role.slug}`, { ...NEW_ROLE, title: 'Senior EM, Platform', rounds: [{ name: 'Onsite', date: '2027-01-14' }] });
    const detail = RoleDetailSchema.parse(await response.json());
    expect(detail.next).toEqual({ date: '2027-01-14', label: 'Onsite' });
    expect(detail.role).toMatchObject({ slug: role.slug, title: 'Senior EM, Platform', level: { id: 'senior_em' }, rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }] });
    expect((await timeline(role.slug)).at(-1)).toMatchObject({ kind: 'edited', fields: ['title', 'rounds'] });
    await send('PUT', `/roles/${role.slug}`, { ...NEW_ROLE, title: 'Senior EM, Platform', rounds: [{ name: 'Onsite', date: '2027-01-14' }] });
    expect((await timeline(role.slug)).filter((e) => e.kind === 'edited')).toHaveLength(1);
  });

  it('archives and restores with events, keeping the files', async () => {
    const { send, create, timeline } = await setup();
    const { role } = await create();
    const archived = RoleDetailSchema.parse(await (await send('PUT', `/roles/${role.slug}/archived`, { archived: true })).json());
    expect(archived.role.archived).toBe(true);
    expect(RoleListSchema.parse(await (await send('GET', '/roles')).json()).roles[0]!.archived).toBe(true);
    await send('PUT', `/roles/${role.slug}/archived`, { archived: false });
    expect((await timeline(role.slug)).map((e) => e.kind)).toEqual(['created', 'archived', 'restored']);
  });
});

describe('roles follow the files', () => {
  it('shows hand edits, added and removed folders, and lists invalid files', async () => {
    const { send, create, folder, libraryDir } = await setup();
    const first = (await create()).role;
    const second = (await create({ ...NEW_ROLE, company: 'Kestrel' })).role;
    await send('GET', '/roles');
    const file = join(folder(first.slug), 'role.yaml');
    await writeFile(file, (await readFile(file, 'utf8')).replace('stage: researching', 'stage: offer'));
    await rm(folder(second.slug), { recursive: true });
    await mkdir(join(libraryDir!, 'roles', 'copied-in'), { recursive: true });
    await writeFile(join(libraryDir!, 'roles', 'copied-in', 'role.yaml'), 'company: Copied\ntitle: EM\ntrack: em\n');
    await mkdir(join(libraryDir!, 'roles', 'broken'), { recursive: true });
    await writeFile(join(libraryDir!, 'roles', 'broken', 'role.yaml'), 'company: Broken\ntrack: em\n');
    const list = RoleListSchema.parse(await (await send('GET', '/roles')).json());
    expect(list.roles.map((r) => [r.slug, r.stage])).toEqual([['copied-in', 'researching'], [first.slug, 'offer']]);
    expect(list.issues).toEqual([{ file: join(libraryDir!, 'roles', 'broken', 'role.yaml'), field: 'title', message: 'Required.' }]);
    expect((await send('GET', '/roles/copied-in')).status).toBe(200);
    expect((await send('GET', '/roles/broken')).status).toBe(409);
  });

  it('reports a bad timeline line with its number and shows the others', async () => {
    const { send, create, folder } = await setup();
    const { role } = await create();
    await appendFile(join(folder(role.slug), 'timeline.jsonl'), 'not json\n');
    const detail = RoleDetailSchema.parse(await (await send('GET', `/roles/${role.slug}`)).json());
    expect(detail.timeline).toHaveLength(1);
    expect(detail.timelineIssues).toEqual([expect.objectContaining({ field: 'line 2' })]);
  });
});

describe('role themes routes (011)', () => {
  it('extracts suggested themes, then saves the edited list as confirmed', async () => {
    const { send, create, folder } = await setup();
    const { role } = await create();
    const extracted = RoleDetailSchema.parse(await (await send('POST', `/roles/${role.slug}/themes/extract`)).json());
    expect(extracted.themes).toMatchObject({ status: 'suggested', themes: [{ name: 'Team scale', quote: 'Lead 2 teams', setBy: 'ai' }] });
    const saved = await send('PUT', `/roles/${role.slug}/themes`, { themes: [{ name: 'Team scale', keywords: ['teams'], quote: 'Lead 2 teams' }, { name: 'Safety', keywords: ['safety'] }] });
    expect(saved.status).toBe(200);
    expect(RoleDetailSchema.parse(await saved.json()).themes?.status).toBe('confirmed');
    expect(await readFile(join(folder(role.slug), 'themes.yaml'), 'utf8')).toContain('status: confirmed');
  });

  it('names each invalid theme field and refuses extraction without a job description', async () => {
    const { send, create } = await setup();
    const { role } = await create({ ...NEW_ROLE, jobDescription: '' });
    const bad = await send('PUT', `/roles/${role.slug}/themes`, { themes: [{ name: '', keywords: [] }] });
    expect(bad.status).toBe(422);
    expect((await errorOf(bad)).fields?.map((f) => f.field)).toEqual(['themes.0.name', 'themes.0.keywords']);
    const none = await send('POST', `/roles/${role.slug}/themes/extract`);
    expect(none.status).toBe(422);
    expect((await errorOf(none)).fields?.[0]?.field).toBe('jobDescription');
  });
});

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, CatchUpViewSchema, IntakeViewSchema, PlanViewSchema, ReplanPreviewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-22T10:00:00.000Z');
const ITEM = { layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: 'mon', category: 'behavioral', question: null, collection: null, round: null, condition: null, reason: 'Why.' };
const ANSWER = { note: 'Start.', foundation: 'Core.', overlays: [], weeks: [{ week: 1, theme: 'One', items: [{ ...ITEM, title: 'Drill' }] }], readiness: [] };
const INPUT = { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 2, weeklyHours: 3, days: ['mon', 'thu'], roles: [], selfRatings: {} };

async function setup() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'planner/system': ANSWER } } });
  const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { send };
}

const errorOf = async (response: Response) => ApiErrorSchema.parse(await response.json()).error;

describe('plan routes', () => {
  it('builds a plan from the intake and answers the plan view', async () => {
    const { send } = await setup();
    expect(PlanViewSchema.parse(await (await send('GET', '/plan')).json()).plan).toBeNull();
    const built = await send('POST', '/plan', INPUT);
    expect(built.status).toBe(200);
    expect(PlanViewSchema.parse(await built.json()).plan!.weeks[0]!.items[0]).toMatchObject({ id: 'i1', title: 'Drill', status: 'todo' });
    const intake = IntakeViewSchema.parse(await (await send('GET', '/plan/intake')).json());
    expect(intake).toMatchObject({ hasPlan: true, intake: { weeklyHours: 3 } });
  });

  it('names every invalid intake field', async () => {
    const { send } = await setup();
    const response = await send('POST', '/plan', { ...INPUT, tracks: ['em', 'ic'], days: [] });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).fields?.map((f) => f.field)).toEqual(['days', 'targetLevels.ic']);
  });

  it('marks an item, saves rules and undoes the rules change', async () => {
    const { send } = await setup();
    await send('POST', '/plan', INPUT);
    expect(PlanViewSchema.parse(await (await send('PUT', '/plan/items/i1', { status: 'done' })).json()).plan!.weeks[0]!.items[0]!.status).toBe('done');
    expect((await send('PUT', '/plan/items/i1', { status: 'later' })).status).toBe(422);
    expect((await send('PUT', '/plan/items/i9', { status: 'done' })).status).toBe(404);
    const floor = await send('PUT', '/plan/rules', { practiceDays: ['thu'], maxMocksPerWeek: 2, foundationFloor: 20 });
    expect((await errorOf(floor)).fields).toEqual([{ field: 'foundationFloor', message: 'Keep the foundation at 25% or more.' }]);
    const ruled = PlanViewSchema.parse(await (await send('PUT', '/plan/rules', { practiceDays: ['thu'], maxMocksPerWeek: 2, foundationFloor: 25 })).json());
    expect(ruled.plan!.weeks[0]!.items[0]!.day).toBe('thu');
    const undone = PlanViewSchema.parse(await (await send('POST', '/plan/changes/p2/undo')).json());
    expect(undone.plan!.weeks[0]!.items[0]!.day).toBe('mon');
    expect((await errorOf(await send('POST', '/plan/changes/p2/undo'))).code).toBe('already_undone');
  });

  it('answers the catch-up view, previews an option and applies it once', async () => {
    const { send } = await setup();
    expect(CatchUpViewSchema.parse(await (await send('GET', '/plan/catch-up')).json())).toMatchObject({ hasPlan: false });
    await send('POST', '/plan', INPUT);
    const view = CatchUpViewSchema.parse(await (await send('GET', '/plan/catch-up')).json());
    expect(view.options.map((o) => o.id)).toEqual(['trim', 'add-time', 'narrow', 'pause']);
    expect((await errorOf(await send('GET', '/plan/catch-up?week=x'))).fields).toEqual([{ field: 'week', message: 'Pick a week of the plan.' }]);
    expect((await errorOf(await send('POST', '/plan/catch-up/preview', { option: 'add-time', extraHours: 30 }))).fields?.[0]?.field).toBe('extraHours');
    const preview = ReplanPreviewSchema.parse(await (await send('POST', '/plan/catch-up/preview', { option: 'pause' })).json());
    expect((await errorOf(await send('POST', '/plan/catch-up/apply', { option: 'pause' }))).fields?.[0]?.field).toBe('basis');
    expect((await errorOf(await send('POST', '/plan/catch-up/apply', { option: 'pause', basis: '0000000000000000' }))).code).toBe('stale');
    const applied = PlanViewSchema.parse(await (await send('POST', '/plan/catch-up/apply', { option: 'pause', basis: preview.basis })).json());
    expect(applied.changes[0]).toMatchObject({ source: 're-plan', summary: expect.stringMatching(/^Re-plan: Pause for a week/) });
  });
});

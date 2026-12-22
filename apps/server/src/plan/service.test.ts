import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ChangeView, IntakeInput, PlanView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { createRoleService } from '../roles/index.ts';
import { useTempDir } from '../test-helpers.ts';
import type { PlannerAnswer } from './answer.ts';
import { createPlanService } from './service.ts';
import { fact } from './testing.ts';

const tempDir = useTempDir();
let clock = Date.parse('2026-12-22T10:00:00.000Z');
const SLUG = 'northwind-robotics-senior-em';
const ROLE = { company: 'Northwind Robotics', title: 'Senior EM', track: 'em' as const, stage: 'interviewing' as const, rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }] };

const INPUT: IntakeInput = { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 5, days: ['mon', 'wed', 'sat'], roles: [SLUG], selfRatings: { behavioral: 4 } };

type AnswerItem = PlannerAnswer['weeks'][number]['items'][number];
const item = (title: string, extra: Partial<AnswerItem> = {}): AnswerItem => ({
  title, layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: null, category: 'behavioral', question: null, collection: null, round: null, condition: null, reason: 'Why.', ...extra,
});
const answer = (weeks: AnswerItem[][], note = 'Northwind first.'): PlannerAnswer => ({
  note, foundation: 'Core stories.', overlays: [{ role: SLUG, summary: 'Onsite prep.' }],
  weeks: weeks.map((items, i) => ({ week: i + 1, theme: `Theme ${i + 1}`, items })),
  readiness: [{ layer: SLUG, round: 'Onsite', category: 'behavioral', target: 3.5 }],
});

const FITS = answer([[item('Baseline mock', { kind: 'mock' }), item('Design mock', { layer: SLUG, kind: 'mock', category: 'system-design', round: 'Onsite', day: 'sat', question: 'behavioral-led-incident' })], [item('Stories')]]);
const OVER = answer([[item('Core story', { minutes: 120 }), item('Northwind design', { layer: SLUG, minutes: 150 }), item('Northwind values', { layer: SLUG, minutes: 90 })]]);
const UNDER = answer([[item('Rehearse', { minutes: 20 }), item('Northwind A', { layer: SLUG, minutes: 60 }), item('Northwind B', { layer: SLUG, minutes: 60 })]]);
const NONE = answer([[item('Core', { minutes: 30 })], [item('Northwind only', { layer: SLUG })]]);

async function setup(script: unknown = { cases: [{ when: 'Weekly minutes: 300', answer: FITS }] }, options: { library?: boolean; facts?: SessionFact[]; inbox?: ChangeView[] } = {}) {
  const dir = await tempDir();
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'planner/system': script } } });
  const roles = createRoleService({ content, ai, now: () => clock });
  const facts = options.facts ?? [];
  const plans = createPlanService({ content, ai, roles, history: { facts: async () => facts }, inbox: { changes: async () => options.inbox ?? [] }, now: () => clock });
  const planDir = join(libraryDir ?? dir, 'plans', 'main');
  const read = (name: string) => readFile(join(planDir, name), 'utf8');
  const log = async () => (await read('changes.jsonl')).trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
  if (libraryDir) await roles.create(ROLE);
  return { plans, roles, ai, planDir, read, log, facts };
}

const items = (view: PlanView) => view.plan!.weeks.map((w) => w.items.map((i) => i.title));

describe('build', () => {
  it('saves the intake, makes one planner call and saves and logs the plan', async () => {
    const { plans, read, log, ai } = await setup();
    const view = await plans.build(INPUT);
    expect(ai.fake!.calls.filter((c) => c.promptId === 'planner/system')).toHaveLength(1);
    expect(await read('intake.yaml')).toContain('tracks:\n  - em\ntarget_levels:\n  em: senior_em\nweeks: 4\nweekly_hours: 5\n');
    expect(await read('plan.yaml')).toContain('start: 2026-12-21\nweekly_minutes: 300\n');
    expect(items(view)).toEqual([['Baseline mock', 'Design mock'], ['Stories'], [], []]);
    expect(view.plan!.layers.map((l) => l.name)).toEqual(['Foundation', 'Northwind Robotics']);
    expect(await log()).toEqual([expect.objectContaining({ id: 'p1', source: 'generation', summary: 'Built your plan: 4 weeks, foundation + 1 role overlay', reason: 'Northwind first.', before: { plan: null }, trimmed: [] })]);
    expect(view.changes[0]).toMatchObject({ key: 'plan:p1', source: 'generation' });
    expect(view.plan!.note?.text).toBe('Northwind first.');
  });

  it('remembers the dated rounds of each overlay and the question’s category', async () => {
    const { plans, read } = await setup();
    await plans.build(INPUT);
    const text = await read('plan.yaml');
    expect(text).toContain('rounds:\n      - name: Onsite\n        date: 2027-01-14');
    expect(text).toMatch(/title: Design mock\n(.*\n)*?\s+category: behavioral\n\s+question: behavioral-led-incident/);
  });

  it('trims an over-capacity week and lists what was left out', async () => {
    const { plans, log } = await setup({ cases: [{ when: 'Weekly minutes', answer: OVER }] });
    const view = await plans.build(INPUT);
    expect(items(view)[0]).toEqual(['Core story', 'Northwind design']);
    expect((await log())[0]!.trimmed).toEqual([{ week: 1, title: 'Northwind values', why: 'over 5 h' }]);
    expect(view.changes[0]!.details).toEqual(['Week 1: left out “Northwind values” (over 5 h)']);
  });

  it('trims overlay items until the foundation reaches 25%', async () => {
    const { plans } = await setup({ cases: [{ when: 'Weekly minutes', answer: UNDER }] });
    expect(items(await plans.build(INPUT))[0]).toEqual(['Rehearse', 'Northwind A']);
  });

  it('refuses a draft that leaves a week without foundation time, keeping the intake and the plan', async () => {
    const { plans, read, planDir } = await setup({ cases: [{ when: 'Weekly minutes', answer: NONE }] });
    await expect(plans.build(INPUT)).rejects.toMatchObject({ code: 'plan_rejected', status: 502, message: "The planner's draft left week 2 without foundation time. Try again." });
    expect(await read('intake.yaml')).toContain('weekly_hours: 5');
    await expect(readFile(join(planDir, 'plan.yaml'))).rejects.toThrow();
  });

  it('answers a planner failure with its plain message and changes no plan', async () => {
    const { plans } = await setup({ fail: 'timeout' });
    await expect(plans.build(INPUT)).rejects.toMatchObject({ code: 'ai_failed', status: 502 });
  });

  it('logs a second build as a revision holding the previous plan', async () => {
    const { plans, log } = await setup();
    await plans.build(INPUT);
    clock += 60_000;
    const view = await plans.build({ ...INPUT, weeklyHours: 5 });
    const [first, second] = await log();
    expect(second).toMatchObject({ id: 'p2', source: 'revision', summary: 'Rebuilt your plan: 4 weeks, foundation + 1 role overlay' });
    expect((second!.before as { plan: { generated: string } }).plan.generated).toBe((first!.after as { generated: string }).generated);
    expect(view.changes.map((c) => c.id)).toEqual(['p2', 'p1']);
  });

  it('refuses unknown levels, inactive roles and a far end date, naming the field', async () => {
    const { plans, roles } = await setup();
    await expect(plans.build({ ...INPUT, targetLevels: { em: 'staff' } })).rejects.toMatchObject({ code: 'validation_failed', fields: [{ field: 'targetLevels.em' }] });
    await expect(plans.build({ ...INPUT, weeks: undefined, until: '2027-12-01' })).rejects.toMatchObject({ fields: [{ field: 'until' }] });
    await roles.setStage(SLUG, 'closed');
    await expect(plans.build(INPUT)).rejects.toMatchObject({ fields: [{ field: 'roles' }] });
  });

  it('refuses to build without a library', async () => {
    const { plans } = await setup(undefined, { library: false });
    await expect(plans.build({ ...INPUT, roles: [] })).rejects.toMatchObject({ code: 'no_library', status: 409 });
  });
});

describe('intake and view', () => {
  it('says there is no library, then no plan, then gives the saved intake', async () => {
    expect(await (await setup(undefined, { library: false })).plans.view()).toMatchObject({ library: false, plan: null });
    const { plans } = await setup();
    expect(await plans.view()).toMatchObject({ library: true, plan: null, issue: null, changes: [] });
    expect(await plans.intake()).toMatchObject({ library: true, intake: null, hasPlan: false, planner: { provider: 'fake' } });
    await plans.build(INPUT);
    expect(await plans.intake()).toMatchObject({ hasPlan: true, intake: { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 5, days: ['mon', 'wed', 'sat'], roles: [SLUG] } });
  });

  it('reports an invalid plan file by file and field', async () => {
    const { plans, planDir } = await setup();
    await mkdir(planDir, { recursive: true });
    await writeFile(join(planDir, 'plan.yaml'), 'start: 2026-12-21\n');
    expect((await plans.view()).issue).toMatchObject({ file: join(planDir, 'plan.yaml'), field: 'weekly_minutes' });
  });

  it('merges the inbox’s changes into What changed', async () => {
    const inbox: ChangeView = { id: 'c1', at: '2026-12-23T08:00:00.000Z', item: 'x', itemTitle: 'Re: onsite', suggestion: 's1', role: SLUG, roleName: null, type: 'round', summary: 'Added round Onsite', undoneAt: null };
    const { plans } = await setup(undefined, { inbox: [inbox] });
    await plans.build(INPUT);
    expect((await plans.view()).changes.map((c) => c.key)).toEqual(['inbox:c1', 'plan:p1']);
  });
});

describe('hand marks', () => {
  it('saves done, skipped and to-do in the plan file without logging them', async () => {
    const { plans, read, log } = await setup();
    await plans.build(INPUT);
    expect((await plans.setStatus('i3', 'skipped')).plan!.weeks[1]!.items[0]).toMatchObject({ status: 'skipped', doneBy: null });
    expect(await read('plan.yaml')).toContain('status: skipped');
    expect((await plans.setStatus('i3', 'done')).plan!.weeks[1]!.items[0]).toMatchObject({ status: 'done', doneBy: 'you' });
    expect((await plans.setStatus('i3', 'todo')).plan!.weeks[1]!.items[0]!.status).toBe('todo');
    expect(await log()).toHaveLength(1);
  });

  it('refuses to set back an item a session marks done, and an unknown item', async () => {
    const { plans } = await setup(undefined, { facts: [fact('s1', { day: '2026-12-22' })] });
    const view = await plans.build(INPUT);
    expect(view.plan!.weeks[0]!.items[0]).toMatchObject({ status: 'done', doneBy: 'session', session: 's1' });
    await expect(plans.setStatus('i1', 'todo')).rejects.toMatchObject({ code: 'done_by_session', status: 409 });
    await expect(plans.setStatus('i9', 'done')).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });
});

describe('rules and undo', () => {
  it('moves items off a removed day, logs one rules change and undoes it', async () => {
    const { plans, log } = await setup();
    await plans.build(INPUT);
    const view = await plans.saveRules({ practiceDays: ['mon', 'wed'], maxMocksPerWeek: 3, foundationFloor: 25 });
    expect(view.plan!.weeks[0]!.items[1]!.day).toBe('wed');
    expect(view.changes[0]).toMatchObject({ source: 'rules', summary: 'Rules: practice days Mon, Wed (was Mon, Wed, Sat); 1 item moved' });
    const undone = await plans.undo('p2');
    expect(undone.plan!.rules.practiceDays).toEqual(['mon', 'wed', 'sat']);
    expect(undone.plan!.weeks[0]!.items[1]!.day).toBe('sat');
    expect(undone.changes[0]).toMatchObject({ id: 'p2', undoneAt: expect.any(String) });
    expect((await log()).at(-1)).toMatchObject({ id: 'p3', undo: 'p2' });
    await expect(plans.undo('p2')).rejects.toMatchObject({ code: 'already_undone' });
    await expect(plans.undo('p9')).rejects.toMatchObject({ code: 'not_found' });
  });

  it('logs nothing when the rules did not change, and flags rather than fixes the mock limit', async () => {
    const { plans } = await setup();
    await plans.build(INPUT);
    expect((await plans.saveRules({ practiceDays: ['mon', 'wed', 'sat'], maxMocksPerWeek: 3, foundationFloor: 25 })).changes).toHaveLength(1);
    const view = await plans.saveRules({ practiceDays: ['mon', 'wed', 'sat'], maxMocksPerWeek: 1, foundationFloor: 25 });
    expect(view.plan!.weeks[0]!.items).toHaveLength(2);
    expect(view.plan!.weeks[0]!.flags).toEqual([{ kind: 'mocks', message: '2 mocks planned; the rules allow 1.' }]);
  });

  it('refuses to undo a change a later change overtook', async () => {
    const { plans } = await setup();
    await plans.build(INPUT);
    clock += 60_000;
    await plans.build(INPUT);
    await expect(plans.undo('p1')).rejects.toMatchObject({ code: 'overtaken', status: 409, message: 'A later change moved these items. Undo it first.' });
  });

  it('refuses to undo a rules change once the plan was rebuilt', async () => {
    const { plans } = await setup();
    await plans.build(INPUT);
    await plans.saveRules({ practiceDays: ['mon', 'wed', 'sat'], maxMocksPerWeek: 2, foundationFloor: 25 });
    clock += 60_000;
    await plans.build(INPUT);
    await expect(plans.undo('p2')).rejects.toMatchObject({ code: 'overtaken' });
  });

  it('restores the previous plan when a revision is undone, and removes the plan when the first build is', async () => {
    const { plans, planDir } = await setup({ cases: [{ when: 'Weekly minutes: 300', answer: FITS }, { when: 'Weekly minutes: 120', answer: answer([[item('Short', { minutes: 60 })]]) }] });
    await plans.build(INPUT);
    clock += 60_000;
    expect(items(await plans.build({ ...INPUT, weeklyHours: 2 }))[0]).toEqual(['Short']);
    expect(items(await plans.undo('p2'))[0]).toEqual(['Baseline mock', 'Design mock']);
    const gone = await plans.undo('p1');
    expect(gone.plan).toBeNull();
    await expect(readFile(join(planDir, 'plan.yaml'))).rejects.toThrow();
  });
});

describe('auto-adjust', () => {
  it('moves a round’s items when its date moves, logs it once, and keeps them back after an undo', async () => {
    const { plans, roles, log } = await setup();
    await plans.build(INPUT);
    await roles.update(SLUG, { ...ROLE, rounds: [{ name: 'Onsite', date: '2027-01-21', done: false }] });
    const view = await plans.view();
    expect(items(view)).toEqual([['Baseline mock'], ['Stories', 'Design mock'], [], []]);
    expect(view.changes[0]).toMatchObject({ source: 'auto-adjust', summary: "Northwind Robotics's Onsite moved from Jan 14 to Jan 21: 1 item moved 1 week later." });
    await plans.view();
    expect((await log()).filter((l) => l.source === 'auto-adjust')).toHaveLength(1);
    expect(items(await plans.undo('p2'))[0]).toEqual(['Baseline mock', 'Design mock']);
    expect(items(await plans.view())[0]).toEqual(['Baseline mock', 'Design mock']);
  });

  it('skips a role that cannot be read', async () => {
    const { plans, planDir } = await setup();
    await plans.build(INPUT);
    await rm(join(planDir, '..', '..', 'roles', SLUG), { recursive: true });
    const view = await plans.view();
    expect(view.plan!.layers[1]).toMatchObject({ roleState: 'missing' });
  });
});

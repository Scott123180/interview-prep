import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PlanFile, PlanView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { createRoleService } from '../roles/index.ts';
import { useTempDir } from '../test-helpers.ts';
import type { PlannerAnswer } from './answer.ts';
import { renderPlanFile } from './files.ts';
import { createPlanService } from './service.ts';
import { planItem, planWith } from './testing.ts';

const tempDir = useTempDir();
// Tuesday Dec 22, 2026: week 1 of a plan starting Monday Dec 21.
const NOW = Date.parse('2026-12-22T10:00:00.000Z');
const RULES = { rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 } } satisfies Partial<PlanFile>;

async function setup(plan: PlanFile, options: { script?: unknown; facts?: SessionFact[]; now?: number } = {}) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  const planDir = join(libraryDir, 'plans', 'main');
  await mkdir(planDir, { recursive: true });
  await writeFile(join(planDir, 'plan.yaml'), renderPlanFile(plan));
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'planner/system': options.script ?? { cases: [] } } } });
  const now = () => options.now ?? NOW;
  const roles = createRoleService({ content, ai, now });
  const plans = createPlanService({ content, ai, roles, history: { facts: async () => options.facts ?? [] }, inbox: { changes: async () => [] }, now });
  const read = (name: string) => readFile(join(planDir, name), 'utf8');
  const log = async () => (await read('changes.jsonl').catch(() => '')).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
  return { plans, ai, read, log, planDir };
}

const where = (view: PlanView, id: string) => {
  const week = view.plan!.weeks.find((w) => w.items.some((i) => i.id === id))!;
  return `${week.number}:${week.items.find((i) => i.id === id)!.day ?? '-'}`;
};

describe('roll forward on read', () => {
  const SLIGHT = planWith([[planItem('i1', { day: 'mon', minutes: 30 })], []], RULES);

  it('moves a small slip forward, marks it rolled and logs one auto-adjust line', async () => {
    const { plans, read, log } = await setup(SLIGHT);
    const view = await plans.view();
    expect(where(view, 'i1')).toBe('1:wed');
    expect(await read('plan.yaml')).toContain('rolled: true');
    expect(await log()).toEqual([expect.objectContaining({ id: 'p1', source: 'auto-adjust', summary: 'Moved 1 missed item forward: Item i1 → Wed.', before: { items: [{ id: 'i1', week: 1, day: 'mon' }] } })]);
    expect(view.plan!.schedule.state).toBe('on-track');
    await plans.view();
    expect(await log()).toHaveLength(1);
  });

  it('puts the item back on Undo and does not roll it again', async () => {
    const { plans, log } = await setup(SLIGHT);
    await plans.view();
    expect(where(await plans.undo('p1'), 'i1')).toBe('1:mon');
    const again = await plans.view();
    expect(where(again, 'i1')).toBe('1:mon');
    expect(again.plan!.schedule.state).toBe('slightly-behind');
    expect((await log()).map((l) => l.id)).toEqual(['p1', 'p2']);
  });

  it('leaves a plan that is behind as it is', async () => {
    const { plans, log } = await setup(planWith([[planItem('i1', { day: 'mon', minutes: 120 })], []], RULES));
    const view = await plans.view();
    expect(where(view, 'i1')).toBe('1:mon');
    expect(view.plan!.schedule.state).toBe('behind');
    expect(await log()).toEqual([]);
  });
});

// Tue Dec 29, week 2 of 3; 3 h a week. Week 1's i1 and i2 were missed (105 min): behind.
const LATE = Date.parse('2026-12-29T10:00:00.000Z');
const BEHIND = planWith(
  [
    [planItem('i1', { day: 'mon', minutes: 60 }), planItem('i2', { layer: 'northwind', kind: 'story', day: 'sat', minutes: 45 })],
    [planItem('i3', { kind: 'review', day: 'wed', minutes: 30 }), planItem('i4', { kind: 'research-later', minutes: 30 })],
    [planItem('i5', { day: 'mon', minutes: 60 }), planItem('i6', { layer: 'northwind', round: 'Onsite', kind: 'mock', day: 'sat', minutes: 120 })],
  ],
  { ...RULES, weekly_minutes: 180 },
);
const ids = (view: PlanView) => view.plan!.weeks.map((w) => w.items.map((i) => i.id));

describe('catch-up, preview and apply', () => {
  it('offers the four options with Trim recommended and previews, writing nothing', async () => {
    const { plans, log } = await setup(BEHIND, { now: LATE });
    const view = await plans.catchUp();
    expect(view.schedule!.state).toBe('behind');
    expect(view.options.map((o) => [o.id, o.recommended])).toEqual([['trim', true], ['add-time', false], ['narrow', false], ['pause', false]]);
    expect(view.options[0]!.preview!.changes.filter((c) => c.kind === 'drop').map((c) => c.id)).toEqual(['i3', 'i4']);
    expect(view.weeksLeft).toBe(2);
    expect(await log()).toEqual([]);
  });

  it('applies Trim as one re-plan entry that a single Undo reverts, keeping hand done marks', async () => {
    const { plans, log } = await setup(BEHIND, { now: LATE });
    const { basis } = await plans.preview({ option: 'trim' });
    const applied = await plans.apply({ option: 'trim', basis });
    expect(ids(applied).flat()).not.toContain('i4');
    expect(applied.changes[0]).toMatchObject({ source: 're-plan', summary: 'Re-plan: Trim to essentials (2 dropped, 2 moved)' });
    expect((await log())[0]!.details).toEqual(expect.arrayContaining(['Dropped “Item i4” (research can wait)']));
    await plans.setStatus('i5', 'done');
    const undone = await plans.undo('p1');
    expect(ids(undone)).toEqual([['i1', 'i2'], ['i3', 'i4'], ['i5', 'i6']]);
    expect(undone.plan!.weeks[2]!.items[0]!.status).toBe('done');
  });

  it('refuses an Apply made from an older preview', async () => {
    const { plans } = await setup(BEHIND, { now: LATE });
    const { basis } = await plans.preview({ option: 'trim' });
    await plans.setStatus('i3', 'done');
    await expect(plans.apply({ option: 'trim', basis })).rejects.toMatchObject({ code: 'stale', status: 409 });
  });

  it('previews Add time and Narrow focus with other inputs, refusing unknown roles', async () => {
    const { plans } = await setup(BEHIND, { now: LATE });
    expect((await plans.preview({ option: 'add-time', extraHours: 1, weeks: 1 })).summary).toMatch(/^\+1 h\/week for 1 week\./);
    await expect(plans.preview({ option: 'narrow', role: 'nobody' })).rejects.toMatchObject({ code: 'validation_failed', fields: [{ field: 'role' }] });
  });

  it('scopes to a week: only its two options, and not a past week', async () => {
    const { plans } = await setup(BEHIND, { now: LATE });
    expect((await plans.catchUp(3)).options.map((o) => o.id)).toEqual(['week-trim', 'week-move']);
    await expect(plans.catchUp(1)).rejects.toMatchObject({ code: 'validation_failed', fields: [{ field: 'week' }] });
  });

  it('answers without a plan', async () => {
    const dir = await tempDir();
    const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir: join(dir, 'library') });
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
    const plans = createPlanService({ content, ai, roles: createRoleService({ content, ai }), history: { facts: async () => [] }, inbox: { changes: async () => [] }, now: () => LATE });
    expect(await plans.catchUp()).toMatchObject({ library: true, hasPlan: false, options: [] });
    await expect(plans.preview({ option: 'trim' })).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('coach proposals (015)', () => {
  const BLOCK = { summary: 'Lighter week 3', changes: [{ op: 'drop' as const, item: 'i4', reason: 'research can wait' }, { op: 'move' as const, item: 'i3', week: 3, day: 'wed' as const }, { op: 'hours' as const, week: 3, hours: 4 }] };

  it('previews a coach change with a basis, writing nothing', async () => {
    const { plans, log, read } = await setup(BEHIND, { now: LATE });
    const before = await read('plan.yaml');
    const check = await plans.proposalPreview(BLOCK);
    expect(check.state).toBe('ok');
    if (check.state !== 'ok') return;
    expect(check.preview).toMatchObject({ label: 'The coach’s change', summary: 'Lighter week 3' });
    expect(check.preview.basis).toMatch(/^[0-9a-f]{16}$/);
    expect(check.preview.changes.map((c) => [c.kind, c.id, c.reason])).toEqual([['drop', 'i4', 'research can wait'], ['move', 'i3', 'moved to week 3']]);
    expect(await log()).toEqual([]);
    expect(await read('plan.yaml')).toBe(before);
  });

  it('says why a change cannot be used, and when there is no plan', async () => {
    const { plans } = await setup(BEHIND, { now: LATE });
    expect(await plans.proposalPreview({ summary: 'x', changes: [{ op: 'drop', item: 'i99' }] })).toEqual({ state: 'invalid', problem: 'None of the coach’s changes fit your plan: Left out: there is no item i99 in your plan.', warnings: ['Left out: there is no item i99 in your plan.'] });
    const dir = await tempDir();
    const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir: join(dir, 'library') });
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
    const empty = createPlanService({ content, ai, roles: createRoleService({ content, ai }), history: { facts: async () => [] }, inbox: { changes: async () => [] }, now: () => LATE });
    expect(await empty.proposalPreview(BLOCK)).toEqual({ state: 'no-plan' });
  });

  it('applies as one coach entry that a single Undo reverts, keeping hand done marks', async () => {
    const { plans, log } = await setup(BEHIND, { now: LATE });
    const check = await plans.proposalPreview(BLOCK);
    if (check.state !== 'ok') throw new Error('expected a preview');
    const { view, changeId } = await plans.applyProposal({ ...BLOCK, basis: check.preview.basis });
    expect(changeId).toBe('p1');
    expect(ids(view)).toEqual([['i1', 'i2'], [], ['i3', 'i5', 'i6']]);
    expect(view.changes[0]).toMatchObject({ id: 'p1', source: 'coach', summary: 'Coach: Lighter week 3 (1 dropped, 1 moved)', reason: 'Lighter week 3' });
    expect((await log())[0]!.details).toEqual(['Dropped “Item i4” (research can wait)', 'Moved “Item i3” from week 2 to week 3 (moved to week 3)', 'Week 3: 4 h available (was 3 h)']);
    await plans.setStatus('i5', 'done');
    const undone = await plans.undo('p1');
    expect(ids(undone)).toEqual([['i1', 'i2'], ['i3', 'i4'], ['i5', 'i6']]);
    expect(undone.plan!.weeks[2]!.items[0]!.status).toBe('done');
  });

  it('refuses a stale basis and an invalid change', async () => {
    const { plans } = await setup(BEHIND, { now: LATE });
    const check = await plans.proposalPreview(BLOCK);
    if (check.state !== 'ok') throw new Error('expected a preview');
    await plans.setStatus('i5', 'done');
    await expect(plans.applyProposal({ ...BLOCK, basis: check.preview.basis })).rejects.toMatchObject({ code: 'stale', status: 409 });
    const fresh = await plans.proposalPreview(BLOCK);
    if (fresh.state !== 'ok') throw new Error('expected a preview');
    await expect(plans.applyProposal({ summary: 'x', changes: [{ op: 'drop', item: 'i99' }], basis: fresh.preview.basis })).rejects.toMatchObject({ code: 'invalid_proposal', status: 409 });
  });
});

type Raw = PlannerAnswer['weeks'][number]['items'][number];
const raw = (title: string, extra: Partial<Raw> = {}): Raw => ({ title, layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: null, category: null, question: null, collection: null, round: null, condition: null, reason: 'Fresh.', ...extra });
const rebuilt = (weeks: Raw[][]): PlannerAnswer => ({
  note: 'Onsite first.', foundation: 'Core.', overlays: [{ role: 'northwind', summary: 'Design.' }], readiness: [],
  weeks: weeks.map((items, i) => ({ week: i + 1, theme: `New ${i + 1}`, items })),
});
const VALID = rebuilt([[raw('Fresh drill', { day: 'mon', minutes: 60 })], [raw('Onsite mock', { layer: 'northwind', kind: 'mock', day: 'sun', minutes: 60 }), raw('Core review', { day: 'mon', minutes: 60 }), raw('Huge', { minutes: 200 })]]);
const NO_FOUNDATION = rebuilt([[raw('Fresh drill')], [raw('Onsite only', { layer: 'northwind' })]]);
const script = (answer: PlannerAnswer) => ({ cases: [{ when: 'Time left this week', answer }] });

describe('rebuild', () => {
  it('asks the planner once, saves the proposal and changes no plan; Apply takes it', async () => {
    const { plans, ai, read } = await setup(BEHIND, { now: LATE, script: script(VALID) });
    const before = await read('plan.yaml');
    const preview = await plans.preview({ option: 'rebuild' });
    expect(ai.fake!.calls).toHaveLength(1);
    const prompt = ai.fake!.calls[0]!.prompt;
    expect(prompt).toContain('Week 1: Mon, Dec 28, 2026');
    expect(prompt).not.toContain('Week 3:');
    expect(prompt).toContain('Time left this week (week 1): 120 minutes');
    expect(prompt).toMatch(/# Missed\n\n- Item i1 · foundation · Drill · week 1\n- Item i2 · northwind · Story · week 1/);
    expect(preview.summary).toBe('Rebuild weeks 2–3 around your progress: 3 new items.');
    expect(preview.warnings).toEqual(['Week 3: left out “Huge” (over 3 h)']);
    expect(await read('proposal.yaml')).toContain('option: rebuild');
    expect(await read('plan.yaml')).toBe(before);
    expect((await plans.catchUp()).rebuild.proposal?.summary).toBe(preview.summary);
    const applied = await plans.apply({ option: 'rebuild', basis: preview.basis });
    expect(applied.plan!.weeks.map((w) => w.items.map((i) => [i.title, i.day ?? null]))).toEqual([
      [['Item i1', 'mon'], ['Item i2', 'sat']],
      [['Fresh drill', 'wed']],
      [['Onsite mock', 'sat'], ['Core review', 'mon']],
    ]);
    expect(applied.plan!.weeks[0]!.items.map((i) => i.status)).toEqual(['skipped', 'skipped']);
    await expect(read('proposal.yaml')).rejects.toThrow();
  });

  it('refuses a draft that leaves a week without foundation time', async () => {
    const { plans } = await setup(BEHIND, { now: LATE, script: script(NO_FOUNDATION) });
    await expect(plans.preview({ option: 'rebuild' })).rejects.toMatchObject({ code: 'plan_rejected', status: 502, message: "The planner's draft left week 3 without foundation time. Try again." });
  });

  it('answers a planner failure plainly, and Apply without a proposal with 404', async () => {
    const { plans } = await setup(BEHIND, { now: LATE, script: { fail: 'timeout' } });
    await expect(plans.preview({ option: 'rebuild' })).rejects.toMatchObject({ code: 'ai_failed', status: 502 });
    const { basis } = await plans.preview({ option: 'trim' });
    await expect(plans.apply({ option: 'rebuild', basis })).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });
});

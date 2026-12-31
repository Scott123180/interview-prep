import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PlanBody, PlanView, RoleDetail, RoleSummary } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createPickService } from './service.ts';
import { fact, item, planBody } from './testing.ts';

const tempDir = useTempDir();
const WORDED = { picks: [{ number: 2, reasons: ['Second, worded.'] }, { number: 1, reasons: ['First, worded.'] }, { number: 3, reasons: ['Third, worded.'] }] };
const PLAN = planBody([item('i1', { title: 'Today item', day: 'tue', question: 'behavioral-led-incident' }), item('i2', { title: 'Saturday item', day: 'sat', question: 'people-underperformer', category: 'people-management' }), item('i3', { title: 'Any day item', question: 'open-ended-why-us', category: 'open-ended' }), item('i4', { title: 'Overdue item', day: 'mon', question: 'behavioral-conflict-peer' })], { layers: [{ id: 'foundation', kind: 'foundation', name: 'Foundation', title: null, summary: 'S.', share: 100, next: null, roleState: null }] });
const KESTREL: RoleSummary = { slug: 'kestrel', company: 'Kestrel Health', title: 'Staff SWE', track: 'ic', stage: 'screening', levelName: null, level: null, pending: false, next: null, lesson: null, archived: false };

interface Options { script?: unknown; library?: boolean; plan?: PlanBody | null }

async function setup(options: Options = {}) {
  const dir = await tempDir();
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'coach/picks-system': options.script ?? WORDED } } });
  const state = { today: '2026-12-22', facts: [] as SessionFact[], plan: options.plan === undefined ? PLAN : options.plan };
  const planView = async (): Promise<PlanView> => ({ library: libraryDir !== undefined, file: null, issue: null, today: state.today, planner: { provider: 'fake', model: 'm', effort: 'high' }, plan: state.plan, changes: [], changeIssues: [] });
  const detail = { role: { slug: 'kestrel', company: 'Kestrel Health', title: 'Staff SWE', rounds: [] } } as unknown as RoleDetail;
  const picks = createPickService({
    content, ai, plans: { view: planView }, history: { facts: async () => state.facts },
    roles: { list: async () => ({ roles: [KESTREL], issues: [], library: true }), get: async () => detail },
    now: () => Date.parse(`${state.today}T08:00:00.000Z`),
  });
  const calls = () => ai.fake!.calls.filter((c) => c.promptId === 'coach/picks-system').length;
  const file = () => readFile(join(libraryDir ?? dir, 'plans', 'main', 'picks.yaml'), 'utf8');
  return { picks, state, calls, file, libraryDir };
}

describe('pick service', () => {
  it('answers the deterministic pick as pending without calling the AI', async () => {
    const { picks, calls } = await setup();
    const view = await picks.view();
    expect(view).toMatchObject({ library: true, hasPlan: true, wording: 'pending', pick: { title: 'Today item', fromPlan: true }, generatedAt: null });
    expect(view.alternates).toHaveLength(2);
    expect(calls()).toBe(0);
  });

  it('words the top three once, saves them, and reuses the file without another call', async () => {
    const { picks, calls, file } = await setup();
    const worded = await picks.refresh();
    expect(worded).toMatchObject({ wording: 'coach', pick: { title: 'Overdue item', reasons: ['Second, worded.'] }, generatedAt: '2026-12-22T08:00:00.000Z' });
    expect(await file()).toContain('wording: coach');
    expect(await picks.view()).toMatchObject({ wording: 'coach', pick: { title: 'Overdue item' } });
    await picks.refresh();
    expect(calls()).toBe(1);
  });

  it('words again on a new day, after a new finished session, and when forced', async () => {
    const { picks, state, calls } = await setup();
    await picks.refresh();
    state.today = '2026-12-23';
    expect((await picks.view()).wording).toBe('pending');
    await picks.refresh();
    state.facts = [fact('s1', { day: '2026-12-23', started: '2026-12-23T07:00:00.000Z' })];
    expect((await picks.view()).wording).toBe('pending');
    await picks.refresh();
    await picks.refresh({ force: true });
    expect(calls()).toBe(4);
  });

  it('is not reworded or rescored by a solo coding attempt (036, FR-044)', async () => {
    const { picks, state, calls } = await setup();
    await picks.refresh();
    const solo = { question: 'behavioral-led-incident', language: 'python', solved: true, withHelp: false, solveMs: 1000, timeMs: 1000, hints: 0, firstSubmit: true, submitted: true, hidden: null } as unknown as SessionFact['solo'];
    state.facts = [fact('solo-1', { day: '2026-12-22', started: '2026-12-22T07:00:00.000Z', type: 'solo-coding', questions: ['behavioral-led-incident'], solo })];
    expect((await picks.view()).wording).toBe('coach');
    await picks.refresh();
    expect(calls()).toBe(1);
  });

  it('keeps the template reasons with the failure when the coach fails or answers unusably', async () => {
    for (const script of [{ fail: 'not_signed_in' }, { picks: [{ number: 1, reasons: ['Only one.'] }] }]) {
      const { picks, file, calls } = await setup({ script });
      const view = await picks.refresh();
      expect(view).toMatchObject({ wording: 'template', pick: { title: 'Today item', reasons: ['It’s on your plan for today.', 'It keeps the foundation at 25% or more of this week.'] } });
      expect(view.failure).toMatch(/fake provider/);
      expect(await file()).toContain('wording: template');
      await picks.refresh();
      expect(calls()).toBe(1);
    }
  });

  it('shares one call between concurrent refreshes', async () => {
    const { picks, calls } = await setup();
    await Promise.all([picks.refresh(), picks.refresh(), picks.refresh()]);
    expect(calls()).toBe(1);
  });

  it('sets a pick aside for the day without a call, and refuses a key that is not shown', async () => {
    const { picks, calls, file, state } = await setup();
    await picks.refresh();
    const aside = await picks.notToday('item:i4');
    expect(aside).toMatchObject({ wording: 'coach', setAside: 1, pick: { title: 'Today item', reasons: ['First, worded.'] } });
    expect(aside.alternates.map((a) => a.title)).toEqual(['Any day item', 'Saturday item']);
    expect(await file()).toContain('- item:i4');
    await expect(picks.notToday('item:i9')).rejects.toMatchObject({ code: 'not_found', status: 404 });
    state.facts = [fact('s1')];
    expect((await picks.refresh()).setAside).toBe(1);
    expect(calls()).toBe(2);
  });

  it('keeps a set-aside key that arrives while a refresh is wording', async () => {
    const { picks, file } = await setup();
    await Promise.all([picks.refresh(), picks.notToday('item:i1')]);
    expect(await file()).toContain('- item:i1');
    expect((await picks.view()).pick?.title).not.toBe('Today item');
  });

  it('makes no call without a plan, and refuses to refresh without a library', async () => {
    const noPlan = await setup({ plan: null });
    expect(await noPlan.picks.refresh()).toMatchObject({ hasPlan: false, pick: null });
    expect(noPlan.calls()).toBe(0);
    const noLibrary = await setup({ library: false, plan: null });
    expect(await noLibrary.picks.view()).toMatchObject({ library: false, hasPlan: false });
    await expect(noLibrary.picks.refresh()).rejects.toMatchObject({ code: 'no_library' });
  });

  it('ignores an invalid file and replaces it', async () => {
    const { picks, libraryDir, file } = await setup();
    await mkdir(join(libraryDir!, 'plans', 'main'), { recursive: true });
    await writeFile(join(libraryDir!, 'plans', 'main', 'picks.yaml'), 'day: [');
    expect((await picks.view()).wording).toBe('pending');
    await picks.refresh();
    expect(await file()).toContain('wording: coach');
  });
});

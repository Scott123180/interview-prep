import type { ChangeView, RoleSummary } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { readPlanLog } from './files.ts';
import { fact, planItem, planWith } from './testing.ts';
import { buildPlanBody, mergeChanges, type ViewInput } from './view.ts';

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir: undefined });
const summary = (slug: string, extra: Partial<RoleSummary> = {}): RoleSummary => ({
  slug, company: 'Northwind Robotics', title: 'Senior EM', track: 'em', stage: 'interviewing', levelName: null, level: null, pending: false, next: null, lesson: null, archived: false, ...extra,
});
const plan = planWith(
  [
    [planItem('i1', { minutes: 60, category: 'system-design', kind: 'mock' }), planItem('i2', { layer: 'northwind', minutes: 180, also: ['foundation'], question: 'behavioral-led-incident', category: 'behavioral', round: 'Onsite' })],
    [planItem('i3', { layer: 'northwind', minutes: 300, kind: 'mock' }), planItem('i4', { minutes: 60, kind: 'mock' })],
  ],
  { rules: { practice_days: ['mon'], max_mocks_per_week: 1, foundation_floor: 25 } },
);
const LOG = readPlanLog(JSON.stringify({ id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation', summary: 'Built your plan', reason: 'Nearest date first.', before: { plan: null }, after: { generated: plan.generated } }), 'c');

function input(extra: Partial<ViewInput> = {}): ViewInput {
  return { plan, today: '2026-12-22', roles: [summary('northwind', { next: { date: '2027-01-14', label: 'Onsite' } }), summary('kestrel', { company: 'Kestrel' })], snapshot: content.snapshot(), facts: [], log: LOG, ...extra };
}

describe('buildPlanBody', () => {
  it('names layers, gives their share of planned time and their next date', () => {
    const body = buildPlanBody(input());
    expect(body.layers).toEqual([
      { id: 'foundation', kind: 'foundation', name: 'Foundation', title: null, summary: 'Core.', share: 50, next: null, roleState: null },
      { id: 'northwind', kind: 'role', name: 'Northwind Robotics', title: 'Senior EM', summary: 'Design.', share: 80, next: { name: 'Onsite', date: '2027-01-14' }, roleState: 'active' },
    ]);
    expect(body.notInPlan).toEqual([{ slug: 'kestrel', name: 'Kestrel' }]);
  });

  it('marks a missing, closed or archived role and names two roles of one company with their titles', () => {
    expect(buildPlanBody(input({ roles: [] })).layers[1]).toMatchObject({ name: 'northwind', roleState: 'missing' });
    expect(buildPlanBody(input({ roles: [summary('northwind', { stage: 'closed' })] })).layers[1]!.roleState).toBe('closed');
    const two = planWith([[planItem('i1')]], { layers: [...plan.layers, { id: 'other', summary: 'x', rounds: [] }] });
    const body = buildPlanBody(input({ plan: two, roles: [summary('northwind'), summary('other', { title: 'Director' })] }));
    expect(body.layers.map((l) => l.name)).toEqual(['Foundation', 'Northwind Robotics · Senior EM', 'Northwind Robotics · Director']);
  });

  it('gives each week its dates, minutes, current flag and rule flags', () => {
    const [one, two] = buildPlanBody(input()).weeks;
    expect(one).toMatchObject({ number: 1, start: '2026-12-21', end: '2026-12-27', plannedMinutes: 240, availableMinutes: 300, foundationMinutes: 240, current: true, flags: [] });
    expect(two!.flags.map((f) => f.kind)).toEqual(['over-capacity', 'mocks', 'floor']);
  });

  it('gives item names and states from sessions', () => {
    const body = buildPlanBody(input({ facts: [fact('s1', { role: 'northwind', questions: ['behavioral-led-incident'] })] }));
    expect(body.weeks[0]!.items[1]).toMatchObject({ id: 'i2', categoryName: 'Behavioral', questionTitle: 'Leading a production incident', round: 'Onsite', day: null, status: 'done', doneBy: 'session', session: 's1' });
  });

  it('knows the current week, the end and when the plan ended', () => {
    expect(buildPlanBody(input()).currentWeek).toBe(1);
    const ended = buildPlanBody(input({ today: '2027-01-04' }));
    expect([ended.currentWeek, ended.ended, ended.end]).toEqual([null, true, '2027-01-03']);
  });

  it('takes the coach note from the newest change not undone, else the plan note', () => {
    expect(buildPlanBody(input()).note).toEqual({ at: '2026-12-21T09:00:00.000Z', text: 'Nearest date first.' });
    const undone = readPlanLog(`${JSON.stringify(LOG.lines[0])}\n{"id":"p2","at":"2026-12-22T09:00:00.000Z","undo":"p1"}`, 'c');
    expect(buildPlanBody(input({ log: undone })).note).toEqual({ at: plan.generated, text: 'Start with a baseline.' });
    const ruled = readPlanLog(`${JSON.stringify(LOG.lines[0])}\n${JSON.stringify({ ...LOG.lines[0], id: 'p2', at: '2026-12-22T09:00:00.000Z', source: 'rules', reason: 'You changed the plan rules.' })}`, 'c');
    expect(buildPlanBody(input({ log: ruled })).note?.text).toBe('Nearest date first.');
  });

  it('gives readiness per target with names', () => {
    expect(buildPlanBody(input()).readiness).toEqual([{ layer: 'northwind', layerName: 'Northwind Robotics', round: 'Onsite', category: 'behavioral', categoryName: 'Behavioral', target: 3.5, mean: null, sessions: 0, label: 'not-measured', previous: null, trend: null }]);
  });
});

describe('buildPlanBody with re-plan additions (014)', () => {
  it('gives the schedule state from item states, with layer names in its reasons', () => {
    const behind = planWith([[planItem('i1', { minutes: 120, day: 'mon' })], [planItem('i2')]], { layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2027-01-01' }] }] });
    expect(buildPlanBody(input({ plan: behind, today: '2026-12-29' })).schedule).toMatchObject({ state: 'behind', reasons: ['1 item missed (2 h) over 2 weeks.', "Northwind Robotics's Onsite is in 3 days."] });
    const practiced = planWith([[planItem('i1', { minutes: 120, day: 'mon', category: 'behavioral' })], [planItem('i2')]]);
    expect(buildPlanBody(input({ plan: practiced, today: '2026-12-29', facts: [fact('s1', { day: '2026-12-21', type: 'behavioral' })] })).schedule.state).toBe('on-track');
  });


  it('counts added time in a week’s available minutes and its capacity flag', () => {
    const extra = planWith([[planItem('i1', { minutes: 330 })]]);
    extra.weeks[0]!.extra_minutes = 60;
    const body = buildPlanBody(input({ plan: extra }));
    expect(body.weeks[0]).toMatchObject({ availableMinutes: 360, flags: [] });
  });
});

describe('mergeChanges', () => {
  it('lists a re-plan line’s details', () => {
    const line = { id: 'p2', at: '2026-12-22T09:00:00.000Z', source: 're-plan', summary: 'Re-plan: Trim to essentials (1 dropped)', before: { plan: null }, after: { generated: plan.generated }, details: ['Dropped “x” (research can wait)'] };
    const [entry] = mergeChanges(readPlanLog(JSON.stringify(line), 'c'), []);
    expect(entry).toMatchObject({ source: 're-plan', details: ['Dropped “x” (research can wait)'] });
  });

  it('says what the answer check left out', () => {
    const log = readPlanLog(JSON.stringify({ ...LOG.lines[0], checks: { dropped: 1, cleared: 2 } }), 'c');
    expect(mergeChanges(log, [])[0]!.details).toEqual([
      '1 planner item was left out: not for a layer or week of this plan.',
      '2 unknown references were removed (a question, category, collection or round not in your library).',
    ]);
  });

  it('lists plan and inbox changes newest first, with trimmed items as details', () => {
    const log = readPlanLog(JSON.stringify({ ...LOG.lines[0], trimmed: [{ week: 2, title: 'Second mock', why: 'over 5 h' }] }), 'c');
    const inbox: ChangeView = { id: 'c1', at: '2026-12-22T08:00:00.000Z', item: 'x', itemTitle: 'Re: onsite', suggestion: 's1', role: 'northwind', roleName: null, type: 'round', summary: 'Moved the onsite', undoneAt: null };
    expect(mergeChanges(log, [inbox])).toEqual([
      { key: 'inbox:c1', id: 'c1', at: inbox.at, source: 'inbox', summary: 'Moved the onsite', reason: 'From the inbox: Re: onsite', details: [], undoneAt: null },
      { key: 'plan:p1', id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation', summary: 'Built your plan', reason: 'Nearest date first.', details: ['Week 2: left out “Second mock” (over 5 h)'], undoneAt: null },
    ]);
  });
});

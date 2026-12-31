import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { item, planBody, planView, week } from './fixtures.ts';
import { PlanScreen } from './PlanScreen.tsx';

function api(view = planView(), writes: (call: Call) => Reply | undefined = () => undefined) {
  return stubFetch((call) => (call.method === 'GET' && call.url === '/api/plan' ? { body: view } : writes(call)));
}

const open = (path = '/plan') => renderRoute(path, '/plan', <PlanScreen />);
const weekSection = (n: number) => screen.getByRole('region', { name: `Week ${n}` });

describe('Prep plan', () => {
  // The fixtures are dated 2026, and dates in the current year are shown without the year: pin the
  // clock so these tests do not start failing on 2027-01-01 (031, time-bomb hunt).
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 12));
  });
  afterEach(() => vi.useRealTimers());

  it('shows the header, coach note, layers, weeks with capacity and items', async () => {
    api();
    open();
    expect(await screen.findByText('Foundation + 1 role overlay · 5 h a week')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Prep plan' })).toBeInTheDocument();
    expect(screen.getByText('Coach, Dec 21:')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start: Baseline mock' })).toHaveAttribute('href', '/practice?question=q1');
    const layers = within(screen.getByRole('list', { name: 'Layers' })).getAllByRole('listitem');
    expect(layers[1]).toHaveTextContent(/Northwind Robotics · Senior EM.*Design and values\.Onsite · Jan 14.*~60% of time/);
    const one = weekSection(1);
    expect(within(one).getByText('Dec 21–27')).toBeInTheDocument();
    expect(within(one).getByText('This week')).toBeInTheDocument();
    expect(within(one).getByRole('img', { name: '1 h planned / 5 h available' })).toBeInTheDocument();
    expect(within(one).getByText('Mock · 30 min · Sat')).toBeInTheDocument();
    expect(within(one).getByText('also counts: Foundation')).toBeInTheDocument();
    expect(within(one).getByRole('link', { name: 'Practice: Northwind design mock' })).toHaveAttribute('href', '/practice?role=northwind&round=Onsite&type=system-design');
    expect(within(weekSection(2)).queryByRole('link', { name: /Practice/ })).toBeNull();
  });

  it('filters by layer, keeping items that also count for it', async () => {
    api();
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Northwind Robotics' }));
    expect(screen.getByRole('button', { name: 'Northwind Robotics' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('location')).toHaveTextContent('/plan?layer=northwind');
    expect(within(weekSection(1)).queryByText('Baseline mock')).toBeNull();
    expect(within(weekSection(2)).getByText('Nothing for this layer this week.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Foundation' }));
    expect(within(weekSection(1)).getByText('Northwind design mock')).toBeInTheDocument();
  });

  it('marks items done, skipped and back, and shows done-by-session with its link', async () => {
    const done = planView({ plan: planBody({ weeks: [week(1, [item('i1', { title: 'Baseline mock', status: 'done', doneBy: 'session', session: 's-1' })]), week(2, [])] }) });
    const calls = api(planView(), (call) => (call.method === 'PUT' ? { body: done } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Mark done: Baseline mock' }));
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', url: '/api/plan/items/i1', body: { status: 'done' } });
    expect(await within(weekSection(1)).findByText('✓ Done')).toBeInTheDocument();
    expect(within(weekSection(1)).getByRole('link', { name: 'session' })).toHaveAttribute('href', '/history/s-1');
    expect(within(weekSection(1)).queryByRole('button', { name: /Not done/ })).toBeNull();
  });

  it('shows over-capacity and rule flags, with Fit to N h on this week and later ones only', async () => {
    const over = { plannedMinutes: 330, flags: [{ kind: 'over-capacity' as const, message: 'Over by 30 min.' }] };
    api(planView({ plan: planBody({ currentWeek: 2, weeks: [week(1, [item('i1', { minutes: 240 })], over), week(2, [item('i2', { minutes: 240 })], { ...over, current: true })] }) }));
    open();
    expect(await screen.findAllByText('Over by 30 min.')).toHaveLength(2);
    expect(within(weekSection(1)).queryByRole('link', { name: /Fit/ })).toBeNull();
    expect(within(weekSection(2)).getByRole('link', { name: 'Fit week 2 to 5 h' })).toHaveAttribute('href', '/plan/catch-up?week=2');
    expect(within(weekSection(2)).getByRole('link', { name: 'Fit week 2 to 5 h' })).toHaveTextContent('Fit to 5 h');
    expect(screen.queryByText(/arrives with re-planning/)).toBeNull();
  });

  it('shows the status of a re-plan applied on the catch-up screen', async () => {
    api();
    renderRoute({ pathname: '/plan', state: { status: 'Applied: Keep 1 must-do item.' } }, '/plan', <PlanScreen />);
    expect(await screen.findByText('Applied: Keep 1 must-do item.')).toBeInTheDocument();
  });

  it('undoes a plan change and an inbox change through the inbox', async () => {
    const changes = [
      { key: 'inbox:c1', id: 'c1', at: '2026-12-22T08:00:00.000Z', source: 'inbox' as const, summary: 'Added round Onsite', reason: 'From the inbox: Re: onsite', details: [], undoneAt: null },
      ...planView().changes,
    ];
    const undone = planView({ changes: [changes[0]!, { ...changes[1]!, undoneAt: '2026-12-22T09:00:00.000Z' }] });
    const calls = api(planView({ changes }), (call) => {
      if (call.url === '/api/plan/changes/p1/undo') return { body: { ...undone, plan: null } };
      if (call.url === '/api/inbox/changes/c1/undo') return { body: { items: [], changes: [], library: true, issues: [], extraction: { provider: 'fake', model: 'm', effort: 'low' } } };
      return undefined;
    });
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'What changed' });
    expect(within(card).getByText('Inbox')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Undo: Added round Onsite' }));
    expect(calls.some((c) => c.url === '/api/inbox/changes/c1/undo')).toBe(true);
    await user.click(within(card).getByRole('button', { name: /^Undo: Built your plan/ }));
    expect(await screen.findByRole('link', { name: 'Get started' })).toBeInTheDocument();
  });

  it('edits the rules, refusing a floor below 25%', async () => {
    const calls = api(planView(), (call) => (call.method === 'PUT' ? { body: planView({ plan: planBody({ rules: { practiceDays: ['mon', 'wed'], maxMocksPerWeek: 2, foundationFloor: 30 } }) }) } : undefined));
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'Plan rules' });
    expect(within(card).getByText('Practice days: Mon, Wed, Sat')).toBeInTheDocument();
    expect(within(card).getByText('Nearest hard date gets time first')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Edit rules' }));
    await user.clear(within(card).getByLabelText('Foundation floor (%)'));
    await user.type(within(card).getByLabelText('Foundation floor (%)'), '20');
    await user.click(within(card).getByRole('button', { name: 'Save rules' }));
    expect(within(card).getByRole('alert')).toHaveTextContent('Keep the foundation at 25% or more.');
    await user.clear(within(card).getByLabelText('Foundation floor (%)'));
    await user.type(within(card).getByLabelText('Foundation floor (%)'), '30');
    await user.click(within(card).getByRole('checkbox', { name: 'Sat' }));
    await user.clear(within(card).getByLabelText('Max mocks a week'));
    await user.type(within(card).getByLabelText('Max mocks a week'), '2');
    await user.click(within(card).getByRole('button', { name: 'Save rules' }));
    expect(calls.at(-1)?.body).toEqual({ practiceDays: ['mon', 'wed'], maxMocksPerWeek: 2, foundationFloor: 30 });
    expect(await within(card).findByText('Practice days: Mon, Wed')).toBeInTheDocument();
  });

  it('shows readiness labels by layer', async () => {
    api();
    open();
    const card = await screen.findByRole('region', { name: 'Readiness' });
    expect(within(card).getByRole('heading', { name: 'Northwind Robotics' })).toBeInTheDocument();
    expect(within(card).getByText('Onsite · Behavioral')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Almost there' })).toHaveAttribute('title', '3.2 of 5 (target 3.5) from 2 graded sessions');
  });

  it('offers Get started without a plan, and names an invalid plan file', async () => {
    api(planView({ plan: null, changes: [] }));
    open();
    expect(await screen.findByText(/No plan yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  });

  it('names the file and field of an invalid plan', async () => {
    api(planView({ plan: null, changes: [], issue: { file: '/lib/plans/main/plan.yaml', field: 'weekly_minutes', message: 'Required.' } }));
    open();
    expect(await screen.findByText('/lib/plans/main/plan.yaml: weekly_minutes: Required.')).toBeInTheDocument();
  });
});

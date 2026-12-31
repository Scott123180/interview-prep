import { screen, within } from '@testing-library/react';
import type { HistoryList } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { chat, entry, historyList } from './fixtures.ts';
import { HistoryScreen } from './HistoryScreen.tsx';

/** Every GET /api/history answers `list` (or `byQuery(search)` when given). */
function api(list: HistoryList | ((search: string) => HistoryList)) {
  return stubFetch((call) => {
    const url = new URL(call.url, 'http://x');
    if (url.pathname !== '/api/history') return undefined;
    return { body: typeof list === 'function' ? list(url.search.slice(1)) : list };
  });
}

const open = (path = '/history', state?: unknown) => renderRoute(state ? { pathname: path, state } : path, '/history', <HistoryScreen />);
const location = () => screen.getByTestId('location').textContent;
const historyCalls = (calls: Call[]) => calls.filter((c) => c.url.startsWith('/api/history')).map((c) => c.url);

const now = new Date();
const daysAgo = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12).toISOString();

describe('History screen: the sessions list', () => {
  it('groups sessions by week and shows each row’s facts', async () => {
    const thisWeek = entry({ id: 'a', startedAt: new Date().toISOString() });
    const old = entry({ id: 'b', startedAt: daysAgo(40), report: { state: 'none', signal: null }, persona: { id: 'bar-raiser', name: 'Bar raiser' }, questionCount: 1 });
    api(historyList([thisWeek, old]));
    open();

    const weeks = await screen.findAllByRole('heading', { level: 2 });
    expect(weeks.map((h) => h.textContent)).toEqual(['This week', expect.stringMatching(/^Week of /)]);
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Behavioral · Senior EM · Hiring manager · 2 questions · 28 min');
    expect(within(rows[0]!).getByText('Lean hire')).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent('Bar raiser · 1 question');
    expect(within(rows[1]!).getByText('Not graded')).toBeInTheDocument();
    expect(within(rows[0]!).getByRole('link')).toHaveAttribute('href', '/history/a');
    expect(screen.getByText('2 sessions')).toBeInTheDocument();
  });

  it('shows the status of a session that has not ended instead of a duration', async () => {
    api(historyList([entry({ status: 'interrupted', endedAt: null, durationMs: null })]));
    open();
    expect(await screen.findByRole('listitem')).toHaveTextContent('2 questions · Interrupted');
  });

  it('links a loop round to its loop (023)', async () => {
    api(historyList([entry({ id: 'a', loop: { id: 'x-loop', round: 2, of: 4 } })]));
    open();
    const row = await screen.findByRole('listitem');
    expect(within(row).getByRole('link', { name: 'Loop round 2 of 4' })).toHaveAttribute('href', '/loops/x-loop');
  });

  it('shows a solo coding attempt with its problem and result, linking to the read-only attempt (036)', async () => {
    const solo = entry({ id: 's1', type: { id: 'solo-coding', name: 'Solo coding' }, solo: { problem: 'Find two payments', result: 'solved-with-help', language: 'go', timeMs: 845_000, hints: 1 } });
    api(historyList([solo]));
    open();
    const row = await screen.findByRole('listitem');
    expect(row).toHaveTextContent('Solo coding · Find two payments · Go · 14:05 · 1 hint');
    expect(within(row).getByText('Solved with help')).toBeInTheDocument();
    expect(within(row).getByRole('link')).toHaveAttribute('href', '/history/solo/s1');
  });

  it('points to Practice when there are no sessions yet', async () => {
    api(historyList([]));
    open();
    expect(await screen.findByText('No sessions yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a mock interview' })).toHaveAttribute('href', '/practice');
  });

  it('points to Settings when no library folder is chosen', async () => {
    api(historyList([], { library: false }));
    open();
    expect(await screen.findByText('Choose a library folder in Settings to keep your sessions.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });

  it('lists session files that cannot be read, naming the file and the field', async () => {
    api(historyList([entry()], { issues: [{ file: '/lib/sessions/x/session.md', field: 'level', message: 'Use a level id.' }] }));
    open();
    expect(await screen.findByText('/lib/sessions/x/session.md: level: Use a level id.')).toBeInTheDocument();
  });

  it('announces a status passed by the previous screen', async () => {
    api(historyList());
    open('/history', { status: 'Deleted the session from Dec 9.' });
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted the session from Dec 9.');
  });

  it('opens the Trends tab with one press', async () => {
    stubFetch((call) => {
      if (call.url.startsWith('/api/history')) return { body: historyList() };
      if (call.url === '/api/trends') return { body: { library: true, today: '2026-12-30', from: '2026-11-30', types: [], weakest: [], delivery: null, start: null } };
      return undefined;
    });
    const { user } = open();
    await screen.findAllByRole('listitem');
    expect(screen.getByRole('tab', { name: 'Sessions' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('tab', { name: 'Trends' }));

    expect(await within(screen.getByRole('tabpanel')).findByRole('region', { name: 'Average score by type, last 30 days' })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).not.toHaveTextContent('Coming in M8');
  });
});

describe('History screen: role sessions (011)', () => {
  it('names the role of a role session and filters by role', async () => {
    const calls = api(historyList([entry({ role: { id: 'northwind', name: 'Northwind Robotics' }, round: 'Onsite' })]));
    const { user } = open();
    expect(await screen.findByRole('listitem')).toHaveTextContent('for Northwind Robotics · Behavioral · Senior EM');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Role' }), 'Northwind Robotics');
    expect(location()).toBe('/history?role=northwind');
    expect(historyCalls(calls).at(-1)).toBe('/api/history?role=northwind');
  });
});

describe('History screen: filters and search', () => {
  it('writes each filter to the address and asks the server with it', async () => {
    const calls = api(historyList());
    const { user } = open();
    await screen.findAllByRole('listitem');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'Behavioral');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Grading' }), 'Lean hire');

    expect(location()).toBe('/history?type=behavioral&grading=lean-hire');
    expect(historyCalls(calls).at(-1)).toBe('/api/history?type=behavioral&grading=lean-hire');
  });

  it('offers the chosen type’s subcategories and drops a subcategory of another type', async () => {
    api(historyList());
    const { user } = open('/history?subcategory=hiring');
    const subcategory = await screen.findByRole('combobox', { name: 'Subcategory' });
    expect(within(subcategory).getAllByRole('option').map((o) => o.textContent)).toEqual(['All subcategories', 'Ownership', 'Hiring']);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'Behavioral');

    expect(within(subcategory).getAllByRole('option').map((o) => o.textContent)).toEqual(['All subcategories', 'Ownership']);
    expect(location()).toBe('/history?type=behavioral');
  });

  it('searches on submit, not on every key, and marks the matches in the snippet', async () => {
    const hit = entry({ match: { text: 'During a canary rollout', marks: [{ start: 9, end: 15 }] } });
    const calls = api((search) => historyList(search.includes('q=') ? [hit] : [entry()]));
    const { user } = open();
    await screen.findAllByRole('listitem');

    await user.type(screen.getByRole('searchbox', { name: 'Search transcripts' }), 'canary');
    expect(historyCalls(calls)).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(location()).toBe('/history?q=canary');
    const mark = await screen.findByText('canary', { selector: 'mark' });
    expect(mark.parentElement).toHaveTextContent('During a canary rollout');
  });

  it('restores the controls from the address', async () => {
    api(historyList());
    open('/history?type=behavioral&persona=bar-raiser&grading=not-graded&from=2026-12-01&to=2026-12-14&q=canary');

    expect(await screen.findByRole('combobox', { name: 'Type' })).toHaveValue('behavioral');
    expect(screen.getByRole('combobox', { name: 'Persona' })).toHaveValue('bar-raiser');
    expect(screen.getByRole('combobox', { name: 'Grading' })).toHaveValue('not-graded');
    expect(screen.getByLabelText('From')).toHaveValue('2026-12-01');
    expect(screen.getByLabelText('To')).toHaveValue('2026-12-14');
    expect(screen.getByRole('searchbox', { name: 'Search transcripts' })).toHaveValue('canary');
  });

  it('says when nothing matches and clears the filters', async () => {
    api((search) => (search ? historyList([], { total: 3 }) : historyList([entry()], { total: 3 })));
    const { user } = open('/history?grading=hire');

    expect(await screen.findByText('No session matches these filters.')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!);

    expect(location()).toBe('/history');
    expect(await screen.findByText('1 of 3 sessions')).toBeInTheDocument();
  });
});

const COACH_TYPES = { types: [{ id: 'behavioral', name: 'Behavioral' }, { id: 'coach-chats', name: 'Coach chats' }], subcategories: [{ id: 'ownership', name: 'Ownership', type: 'behavioral' }], personas: [{ id: 'bar-raiser', name: 'Bar raiser' }], roles: [{ id: 'northwind', name: 'Northwind Robotics' }] };

describe('History screen: coach chats (030)', () => {
  it('lists a coach conversation with the sessions and opens it on the Coach screen', async () => {
    const conversation = chat({ id: 'c1', startedAt: daysAgo(1), messageCount: 6 });
    api(historyList([entry({ id: 's1', startedAt: daysAgo(3) })], { chats: [conversation], chatTotal: 1 }));
    open();
    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Coach · Weekly check-in · Next week is Christmas · 6 messages');
    expect(within(rows[0]!).getByRole('link')).toHaveAttribute('href', '/coach/c1');
    expect(within(rows[0]!).queryByText('Plan changed')).not.toBeInTheDocument();
    expect(screen.getByText('1 session · 1 coach chat')).toBeInTheDocument();
  });

  it('says one message, and shows the applied plan changes with a link to the plan', async () => {
    api(historyList([], { chats: [chat({ messageCount: 1, planChanges: ['Move the design mock', 'A lighter week'] })], chatTotal: 1 }));
    open();
    const row = await screen.findByRole('listitem');
    expect(row).toHaveTextContent('· 1 message');
    expect(within(row).getByText('Plan changed')).toBeInTheDocument();
    expect(row).toHaveTextContent('Move the design mock; A lighter week');
    expect(within(row).getByRole('link', { name: 'See plan' })).toHaveAttribute('href', '/plan');
  });

  it('lists conversations instead of saying there are no sessions yet', async () => {
    api(historyList([], { chats: [chat()], chatTotal: 1 }));
    open();
    expect(await screen.findByRole('listitem')).toHaveTextContent('Coach');
    expect(screen.queryByText('No sessions yet.')).not.toBeInTheDocument();
  });

  it('marks the matches in a coach snippet', async () => {
    api(historyList([], { chats: [chat({ match: { text: 'Keep the canary drill', marks: [{ start: 9, end: 15 }] } })], chatTotal: 1 }));
    open('/history?q=canary');
    const mark = await screen.findByText('canary', { selector: 'mark' });
    expect(mark.parentElement).toHaveTextContent('Keep the canary drill');
  });

  it('hides the session-only filters for Type Coach chats and clears them', async () => {
    const calls = api(historyList([entry()], { chats: [chat()], chatTotal: 1, options: COACH_TYPES }));
    const { user } = open('/history?persona=bar-raiser&grading=graded');
    await screen.findAllByRole('listitem');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'Coach chats');

    expect(location()).toBe('/history?type=coach-chats');
    expect(historyCalls(calls).at(-1)).toBe('/api/history?type=coach-chats');
    for (const name of ['Subcategory', 'Persona', 'Role', 'Grading']) expect(screen.queryByRole('combobox', { name })).not.toBeInTheDocument();
  });
});

describe('History screen: plan weeks and tags (030)', () => {
  const plan = { start: '2026-11-30', weeks: 4 };

  it('heads a week inside the plan with its plan week', async () => {
    api(historyList([entry({ startedAt: new Date().toISOString(), planWeek: 3 })], { plan: { start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 14).toLocaleDateString('en-CA'), weeks: 4 } }));
    open();
    expect((await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)).toEqual(['This week · plan week 3']);
  });

  it('tags a session that counted for the plan, naming the items', async () => {
    api(historyList([entry({ planWeek: 1, planItems: [{ id: 'i4', title: 'Incident drill' }, { id: 'i5', title: 'Pitch run' }] }), entry({ id: 'other', startedAt: new Date(2026, 11, 1, 9).toISOString() })], { plan }));
    open();
    const rows = await screen.findAllByRole('listitem');
    const tag = within(rows[0]!).getByText(/^Plan ✓/);
    expect(tag).toHaveAttribute('title', 'Counted for the plan: Incident drill, Pitch run');
    expect(tag).toHaveTextContent('Counted for the plan: Incident drill, Pitch run');
    expect(within(rows[1]!).queryByText(/^Plan ✓/)).not.toBeInTheDocument();
  });

  it('offers the Plan filter only with a plan and writes it to the address', async () => {
    api(historyList([entry()], { plan }));
    const { user } = open();
    const select = await screen.findByRole('combobox', { name: 'Plan' });
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['Any', 'Counted for the plan', 'Plan week 1', 'Plan week 2', 'Plan week 3', 'Plan week 4']);
    await user.selectOptions(select, 'Plan week 2');
    expect(location()).toBe('/history?plan=2');
  });

  it('has no Plan filter without a plan', async () => {
    api(historyList([entry()]));
    open();
    await screen.findAllByRole('listitem');
    expect(screen.queryByRole('combobox', { name: 'Plan' })).not.toBeInTheDocument();
  });
});

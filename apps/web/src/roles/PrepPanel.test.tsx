import { screen, waitFor, within } from '@testing-library/react';
import type { HistoryList, PlanView, RoleDetail, TaxonomyWithCounts } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { entry, historyList } from '../history/fixtures.ts';
import { item, planBody, planView, week } from '../plan/fixtures.ts';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { CONFIRMED_THEMES, detail, SUGGESTED_THEMES } from './fixtures.ts';
import { RoleScreen } from './RoleScreen.tsx';

const SLUG = 'northwind-senior-em';
const JD = 'Experience scaling teams. You own on-call health.';

const TAXONOMY: TaxonomyWithCounts = {
  total: 0,
  categories: [
    { id: 'behavioral', name: 'Behavioral', rounds: ['values'], questionCount: 0, subcategories: [] },
    { id: 'coding', name: 'Coding', questionCount: 0, subcategories: [] },
  ],
};

function api(shown: RoleDetail, options: { after?: (call: Call) => unknown; sessions?: HistoryList; plan?: PlanView } = {}) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === `/api/roles/${SLUG}`) return { body: shown };
    if (call.url === '/api/plan') return { body: options.plan ?? planView({ plan: null, changes: [] }) };
    if (call.url === '/api/taxonomy') return { body: TAXONOMY };
    if (call.url.startsWith('/api/history')) return { body: options.sessions ?? historyList([]) };
    const answer = options.after?.(call);
    return answer === undefined ? undefined : (answer as { status: number; body: unknown }).status ? (answer as { status: number; body: unknown }) : { body: answer };
  });
}

const open = () => renderRoute(`/roles/${SLUG}?tab=prep`, '/roles/:slug', <RoleScreen />);
const themesCard = () => screen.findByRole('region', { name: 'Themes from the job description' });

describe('Prep tab: themes', () => {
  it('asks for a job description first', async () => {
    api(detail());
    open();
    const card = await themesCard();
    expect(card).toHaveTextContent('Add a job description to find its themes.');
    expect(within(card).getByRole('link', { name: 'Edit details' })).toHaveAttribute('href', `/roles/${SLUG}/edit`);
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('says what extraction sends and shows the suggested themes with their quotes', async () => {
    const calls = api(detail({ jobDescription: JD }), { after: () => detail({ jobDescription: JD }, { themes: { ...SUGGESTED_THEMES, leftOut: 1 } }) });
    const { user } = open();
    const card = await themesCard();
    expect(card).toHaveTextContent('Sends the company, title and job description to Claude · claude-opus-5-5 · low (the Extraction job).');
    await user.click(within(card).getByRole('button', { name: 'Extract themes' }));
    expect(calls.at(-1)).toMatchObject({ method: 'POST', url: `/api/roles/${SLUG}/themes/extract` });
    const list = await within(card).findByRole('list', { name: 'Themes' });
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('Scaling teams');
    expect(list).toHaveTextContent('scaling, hiring');
    expect(within(list).getByText('Experience scaling teams').tagName).toBe('Q');
    expect(card).toHaveTextContent('Suggested · not confirmed');
    expect(card).toHaveTextContent('1 left out: its quote is not in the job description.');
  });

  it('confirms suggested themes as they are', async () => {
    const calls = api(detail({ jobDescription: JD }, { themes: SUGGESTED_THEMES }), { after: () => detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES }) });
    const { user } = open();
    await user.click(within(await themesCard()).getByRole('button', { name: 'Confirm themes' }));
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', url: `/api/roles/${SLUG}/themes`, body: { themes: [{ name: 'Scaling teams', keywords: ['scaling', 'hiring'], quote: 'Experience scaling teams' }, { name: 'On-call health', keywords: ['on-call', 'incident'], quote: 'on-call health' }] } });
    expect(await within(await themesCard()).findByText('Confirmed ✓')).toBeInTheDocument();
  });

  it('edits, removes and adds themes, saving the list', async () => {
    const calls = api(detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES }), { after: () => detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES }) });
    const { user } = open();
    await user.click(within(await themesCard()).getByRole('button', { name: 'Edit' }));
    const form = screen.getByRole('form', { name: 'Edit themes' });
    await user.clear(within(form).getByRole('textbox', { name: 'Theme 1 name' }));
    await user.type(within(form).getByRole('textbox', { name: 'Theme 1 name' }), 'Growing teams');
    await user.click(within(form).getByRole('button', { name: 'Remove theme 2' }));
    await user.click(within(form).getByRole('button', { name: 'Add theme' }));
    await user.type(within(form).getByRole('textbox', { name: 'Theme 2 name' }), 'Safety');
    await user.type(within(form).getByRole('textbox', { name: 'Theme 2 keywords' }), 'safety, review');
    await user.click(within(form).getByRole('button', { name: 'Save themes' }));
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', body: { themes: [{ name: 'Growing teams', keywords: ['scaling', 'hiring'], quote: 'Experience scaling teams' }, { name: 'Safety', keywords: ['safety', 'review'] }] } });
  });

  it('shows a problem in the edit form without saving', async () => {
    const calls = api(detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES }));
    const { user } = open();
    await user.click(within(await themesCard()).getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByRole('textbox', { name: 'Theme 1 keywords' }));
    await user.click(screen.getByRole('button', { name: 'Save themes' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Theme 1 keywords: Give at least one keyword.');
    expect(calls.filter((c) => c.method === 'PUT')).toEqual([]);
  });

  it('keeps the editor and its edits when saving fails', async () => {
    api(detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES }), { after: () => ({ status: 500, body: { error: { code: 'write_failed', message: 'The disk is full.' } } }) });
    const { user } = open();
    await user.click(within(await themesCard()).getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByRole('textbox', { name: 'Theme 1 name' }));
    await user.type(screen.getByRole('textbox', { name: 'Theme 1 name' }), 'Growing teams');
    await user.click(screen.getByRole('button', { name: 'Save themes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The disk is full.');
    expect(screen.getByRole('textbox', { name: 'Theme 1 name' })).toHaveValue('Growing teams');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('marks out-of-date themes and offers to extract again', async () => {
    api(detail({ jobDescription: JD }, { themes: CONFIRMED_THEMES, themesStale: true }));
    open();
    const card = await themesCard();
    expect(card).toHaveTextContent('The job description changed since these themes were extracted.');
    expect(within(card).getByRole('button', { name: 'Extract again' })).toBeInTheDocument();
  });

  it('shows a failure with Try again, and an unreadable themes file', async () => {
    api(detail({ jobDescription: JD }, { themesIssue: { file: '/lib/roles/x/themes.yaml', field: 'status', message: 'Invalid option' } }), { after: () => ({ status: 502, body: { error: { code: 'ai_failed', message: 'Claude Code did not answer in time.' } } }) });
    const { user } = open();
    const card = await themesCard();
    expect(card).toHaveTextContent('/lib/roles/x/themes.yaml: status: Invalid option');
    await user.click(within(card).getByRole('button', { name: 'Extract themes' }));
    expect(await within(card).findByRole('alert')).toHaveTextContent('Claude Code did not answer in time.');
    expect(within(card).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('Prep tab: rounds, sessions and readiness', () => {
  it('lists upcoming rounds with their type and a Practice this round link', async () => {
    api(detail({ rounds: [{ name: 'Values', date: '2099-01-14', done: false }, { name: 'Coding: data', date: null, done: false }, { name: 'Old', date: '2020-01-01', done: false }] }));
    open();
    const rounds = await screen.findByRole('region', { name: 'Upcoming rounds' });
    // Round types come from the taxonomy, a separate request: wait for them (031: failed once when it answered last).
    await waitFor(() => expect(within(rounds).getAllByRole('listitem')[0]).toHaveTextContent('Behavioral'));
    const items = within(rounds).getAllByRole('listitem');
    expect(items.map((i) => i.textContent?.replace(/Practice this round.*/, ''))).toEqual([expect.stringContaining('Values'), expect.stringContaining('Coding: data')]);
    expect(items[1]).toHaveTextContent('Coding');
    expect(items[1]).not.toHaveTextContent('coming in');
    expect(within(rounds).getByRole('link', { name: 'Practice this round: Values' })).toHaveAttribute('href', `/practice?role=${SLUG}&round=Values`);
    expect(within(rounds).getByRole('link', { name: 'Practice for Northwind Robotics' })).toHaveAttribute('href', `/practice?role=${SLUG}`);
    expect(within(rounds).getByRole('link', { name: 'Practice the full loop' })).toHaveAttribute('href', `/practice?role=${SLUG}&type=full-loop`);
  });

  it('says when there are no upcoming rounds', async () => {
    api(detail());
    open();
    const rounds = await screen.findByRole('region', { name: 'Upcoming rounds' });
    expect(rounds).toHaveTextContent('No upcoming rounds.');
    expect(within(rounds).queryByRole('link', { name: 'Practice the full loop' })).toBeNull();
  });

  it('lists the five most recent sessions for the role with their signal', async () => {
    const sessions = Array.from({ length: 6 }, (_, i) => entry({ id: `s${i}`, round: i === 0 ? 'Onsite' : null, report: i === 0 ? { state: 'ready', signal: 'lean-hire' } : { state: 'none', signal: null } }));
    const calls = api(detail(), { sessions: historyList(sessions) });
    open();
    const recent = await screen.findByRole('region', { name: 'Recent sessions' });
    const rows = await within(recent).findAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent('Behavioral · Onsite');
    expect(rows[0]).toHaveTextContent('Lean hire');
    expect(rows[1]).toHaveTextContent('Behavioral · No round');
    expect(rows[1]).toHaveTextContent('Not graded');
    expect(within(rows[0]!).getByRole('link')).toHaveAttribute('href', '/history/s0');
    expect(within(recent).getByRole('link', { name: 'See all in History' })).toHaveAttribute('href', `/history?role=${SLUG}`);
    expect(calls.some((c) => c.url === `/api/history?role=${SLUG}`)).toBe(true);
  });

  it('says when no session was practiced for the role', async () => {
    api(detail());
    open();
    expect(await screen.findByText('No sessions for this role yet.')).toBeInTheDocument();
  });
});

describe('Prep tab: readiness and plan', () => {
  const card = () => screen.findByRole('region', { name: 'Readiness and plan' });
  const withLayer = (weeks = planBody().weeks) => planView({ plan: planBody({ layers: [planBody().layers[0]!, { ...planBody().layers[1]!, id: SLUG }], readiness: [{ ...planBody().readiness[0]!, layer: SLUG }], weeks }) });

  it('offers Get started without a plan', async () => {
    api(detail());
    open();
    expect(await within(await card()).findByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  });

  it('says when the role is not in the plan', async () => {
    api(detail(), { plan: planView() });
    open();
    expect(await within(await card()).findByText('Northwind Robotics is not in your plan.')).toBeInTheDocument();
    expect(within(await card()).getByRole('link', { name: 'Revise plan' })).toHaveAttribute('href', '/plan/start');
  });

  it('lists no items this week and next once the plan has ended', async () => {
    const ended = withLayer([week(1, [item('i1', { layer: SLUG, title: 'Design mock' })])]);
    api(detail(), { plan: { ...ended, plan: { ...ended.plan!, currentWeek: null, ended: true } } });
    open();
    expect(await within(await card()).findByText('Nothing planned for this role this week or next.')).toBeInTheDocument();
  });

  it('shows the role’s readiness and its items this week and next with Practice links', async () => {
    const weeks = [week(1, [item('i1', { layer: SLUG, title: 'Design mock', kind: 'mock', minutes: 45, category: 'system-design', round: 'Onsite' }), item('i2', { title: 'Core drill' })]), week(2, [item('i3', { layer: SLUG, title: 'Values story', kind: 'story', status: 'done', doneBy: 'you' })])];
    api(detail(), { plan: withLayer(weeks) });
    open();
    const region = await card();
    expect(await within(region).findByText('Onsite · Behavioral')).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Almost there' })).toHaveAttribute('title', '3.2 of 5 (target 3.5) from 2 graded sessions');
    const list = within(region).getAllByRole('listitem').map((li) => li.textContent);
    expect(list.filter((t) => t?.includes('Design mock') || t?.includes('Values story'))).toEqual(['Design mock Mock · 45 min · To do Practice', 'Values story Story · 30 min · ✓ Done']);
    expect(within(region).queryByText('Core drill')).toBeNull();
    expect(within(region).getByRole('link', { name: 'Practice: Design mock' })).toHaveAttribute('href', `/practice?role=${SLUG}&round=Onsite&type=system-design`);
    expect(within(region).getByRole('link', { name: 'Open the plan for Northwind Robotics' })).toHaveAttribute('href', `/plan?layer=${SLUG}`);
  });
});

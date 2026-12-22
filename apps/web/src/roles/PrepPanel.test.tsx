import { screen, within } from '@testing-library/react';
import type { HistoryList, RoleDetail, TaxonomyWithCounts } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { entry, historyList } from '../history/fixtures.ts';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { CONFIRMED_THEMES, detail, SUGGESTED_THEMES } from './fixtures.ts';
import { RoleScreen } from './RoleScreen.tsx';

const SLUG = 'northwind-senior-em';
const JD = 'Experience scaling teams. You own on-call health.';

const TAXONOMY: TaxonomyWithCounts = {
  total: 0,
  categories: [
    { id: 'behavioral', name: 'Behavioral', rounds: ['values'], questionCount: 0, subcategories: [] },
    { id: 'system-design', name: 'System design', questionCount: 0, subcategories: [] },
  ],
};

function api(shown: RoleDetail, options: { after?: (call: Call) => unknown; sessions?: HistoryList } = {}) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === `/api/roles/${SLUG}`) return { body: shown };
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
    api(detail({ rounds: [{ name: 'Values', date: '2099-01-14', done: false }, { name: 'System design: data', date: null, done: false }, { name: 'Old', date: '2020-01-01', done: false }] }));
    open();
    const rounds = await screen.findByRole('region', { name: 'Upcoming rounds' });
    const items = await within(rounds).findAllByRole('listitem');
    expect(items.map((i) => i.textContent?.replace(/Practice this round.*/, ''))).toEqual([expect.stringContaining('Values'), expect.stringContaining('System design: data')]);
    expect(items[0]).toHaveTextContent('Behavioral');
    expect(items[1]).toHaveTextContent('System design · coming in M7');
    expect(within(rounds).getByRole('link', { name: 'Practice this round: Values' })).toHaveAttribute('href', `/practice?role=${SLUG}&round=Values`);
    expect(within(rounds).getByRole('link', { name: 'Practice for Northwind Robotics' })).toHaveAttribute('href', `/practice?role=${SLUG}`);
  });

  it('says when there are no upcoming rounds', async () => {
    api(detail());
    open();
    expect(await screen.findByRole('region', { name: 'Upcoming rounds' })).toHaveTextContent('No upcoming rounds.');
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

  it('says when no session was practiced for the role, and that readiness arrives in M4', async () => {
    api(detail());
    open();
    expect(await screen.findByText('No sessions for this role yet.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Readiness' })).toHaveTextContent('Readiness by round arrives with your prep plan in M4.');
  });
});

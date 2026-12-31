import { screen, waitFor, within } from '@testing-library/react';
import type { RoleDetail } from '@interview-prep/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { detail } from './fixtures.ts';
import { brief, researchView } from './research/fixtures.ts';
import { RoleScreen } from './RoleScreen.tsx';

const SLUG = 'northwind-senior-em';

function api(shown: RoleDetail | null, after?: (call: Call) => RoleDetail) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === `/api/roles/${SLUG}`) return shown ? { body: shown } : { status: 404, body: { error: { code: 'not_found', message: `There is no role "${SLUG}" in your library.` } } };
    return after ? { body: after(call) } : undefined;
  });
}

const open = (path = `/roles/${SLUG}`) => renderRoute(path, '/roles/:slug', <RoleScreen />);
const location = () => screen.getByTestId('location').textContent;

describe('Role page', () => {
  // The fixtures are dated 2026, and dates in the current year are shown without the year: pin the
  // clock so these tests do not start failing on 2027-01-01 (031, time-bomb hunt).
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 12));
  });
  afterEach(() => vi.useRealTimers());

  it('shows the header and the four tabs', async () => {
    api(detail({}, { next: { date: '2027-01-14', label: 'Onsite' } }));
    const { user } = open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Robotics' })).toBeInTheDocument();
    expect(screen.getByText(/Senior EM, Autonomy · Onsite Jan 14/)).toBeInTheDocument();
    expect(screen.getByText('Interviewing')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Overview', 'Research', 'Prep', 'Timeline']);
    await user.click(screen.getByRole('tab', { name: 'Research' }));
    expect(await screen.findByRole('tabpanel')).toHaveTextContent(/No route for GET \/api\/roles\/northwind-senior-em\/research/);
    await user.click(screen.getByRole('tab', { name: 'Prep' }));
    expect(screen.getByRole('region', { name: 'Themes from the job description' })).toBeInTheDocument();
    expect(location()).toBe(`/roles/${SLUG}?tab=prep`);
  });

  it('says when the role does not exist', async () => {
    api(null);
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Role not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Roles' })).toHaveAttribute('href', '/roles');
  });

  it('shows the overview details and their empty states', async () => {
    api(detail({
      rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }, { name: 'Recruiter screen', date: '2026-12-02', done: true }],
      contacts: [{ name: 'J. Okafor', relation: 'Recruiter', email: 'j@example.com' }],
      links: [{ label: 'Job posting', url: 'https://example.com/job' }],
      jobDescription: 'Lead two teams.',
    }));
    open();
    const process = await screen.findByRole('region', { name: 'Interview process' });
    expect(within(process).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['✓ Recruiter screen · Dec 2', 'Onsite · Jan 14, 2027']);
    expect(screen.getByRole('region', { name: 'Job description' })).toHaveTextContent('Lead two teams.');
    expect(screen.getByRole('region', { name: 'People' })).toHaveTextContent('J. Okafor · Recruiter · j@example.com');
    expect(within(screen.getByRole('region', { name: 'Links' })).getByRole('link', { name: 'Job posting' })).toHaveAttribute('rel', 'noreferrer');
    const notes = screen.getByRole('region', { name: 'Notes' });
    expect(notes).toHaveTextContent('Nothing yet.');
    expect(within(notes).getByRole('link', { name: 'Edit details' })).toHaveAttribute('href', `/roles/${SLUG}/edit`);
  });

  it('shows pending research hints under the level and the process, and dismisses one', async () => {
    const b = brief();
    const dismissed = researchView({ brief: { ...b, suggestions: { ...b.suggestions, level: { ...b.suggestions.level!, state: 'dismissed' } } } });
    const calls = stubFetch((call) => {
      if (call.url === `/api/roles/${SLUG}`) return { body: detail() };
      if (call.method === 'GET' && call.url === `/api/roles/${SLUG}/research`) return { body: researchView() };
      if (call.method === 'PUT') return { body: dismissed };
      return undefined;
    });
    const { user } = open();
    const level = await screen.findByRole('complementary', { name: 'Level hint from research' });
    expect(level).toHaveTextContent('Senior EMs lead two or three teams.');
    expect(screen.getByRole('complementary', { name: 'Process hint from research' })).toHaveTextContent('Four rounds');
    await user.click(within(level).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Level hint from research' })).not.toBeInTheDocument());
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', url: `/api/roles/${SLUG}/research/suggestions/level`, body: { action: 'dismiss' } });
    expect(screen.getByRole('complementary', { name: 'Process hint from research' })).toBeInTheDocument();
  });

  it('lists the timeline and adds a note', async () => {
    const withNote = detail({}, { timeline: [...detail().timeline, { at: '2026-12-12T18:00:00.000Z', kind: 'note', text: 'HM call went well' }] });
    const calls = api(detail({}, { timeline: [{ at: '2026-12-01T09:00:00.000Z', kind: 'created', stage: 'researching' }, { at: '2026-12-02T09:00:00.000Z', kind: 'stage', from: 'researching', to: 'applied' }] }), () => withNote);
    const { user } = open(`/roles/${SLUG}?tab=timeline`);
    const items = await screen.findAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['Dec 1Role added in Researching', 'Dec 2Moved from Researching to Applied']);
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(calls.filter((c) => c.method === 'POST')).toEqual([]);
    await user.type(screen.getByRole('textbox', { name: 'Add a note' }), 'HM call went well');
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(calls.at(-1)).toMatchObject({ method: 'POST', url: `/api/roles/${SLUG}/notes`, body: { text: 'HM call went well' } });
    expect(await screen.findByText('HM call went well')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Add a note' })).toHaveValue('');
  });

  it('shows an empty timeline and unreadable lines', async () => {
    api(detail({}, { timeline: [], timelineIssues: [{ file: '/lib/roles/x/timeline.jsonl', field: 'line 2', message: 'Not valid JSON.' }] }));
    open(`/roles/${SLUG}?tab=timeline`);
    expect(await screen.findByText('No events yet.')).toBeInTheDocument();
    expect(screen.getByText('/lib/roles/x/timeline.jsonl: line 2: Not valid JSON.')).toBeInTheDocument();
  });

  it('archives after an inline confirmation and returns to Roles', async () => {
    const calls = api(detail(), () => detail({ archived: true }));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Archive' }));
    await user.click(within(screen.getByRole('group', { name: 'Confirm archive' })).getByRole('button', { name: 'Archive role' }));
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', url: `/api/roles/${SLUG}/archived`, body: { archived: true } });
    await waitFor(() => expect(location()).toBe('/roles'));
  });

  it('offers Restore on an archived role', async () => {
    const calls = api(detail({ archived: true }), () => detail());
    const { user } = open();
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(calls.at(-1)).toMatchObject({ body: { archived: false } });
    expect(await screen.findByRole('button', { name: 'Archive' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Restored Northwind Robotics.');
  });
});

import { fireEvent, screen, within } from '@testing-library/react';
import type { ReadinessView, RoleList, RoleSummary } from '@interview-prep/shared';
import { planBody, planView } from '../plan/fixtures.ts';
import { describe, expect, it } from 'vitest';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { detail, summary } from './fixtures.ts';
import { RolesScreen } from './RolesScreen.tsx';

const list = (roles: RoleSummary[], extra: Partial<RoleList> = {}): RoleList => ({ roles, issues: [], library: true, ...extra });

/** GET /api/roles answers the current list; PUTs change it like the server would. */
function api(initial: RoleList, options: { failStage?: boolean } = {}) {
  let current = initial;
  const calls = stubFetch((call: Call) => {
    if (call.url === '/api/roles' && call.method === 'GET') return { body: current };
    const match = /^\/api\/roles\/([^/]+)\/(stage|archived)$/.exec(call.url);
    if (!match || call.method !== 'PUT') return undefined;
    if (options.failStage) return { status: 409, body: { error: { code: 'config_invalid', message: 'Fix role.yaml first.' } } };
    const patch = call.body as Partial<RoleSummary>;
    current = { ...current, roles: current.roles.map((r) => (r.slug === match[1] ? { ...r, ...patch } : r)) };
    return { body: detail() };
  });
  return calls;
}

const open = (state?: unknown) => renderRoute(state ? { pathname: '/roles', state } : '/roles', '/roles', <RolesScreen />);
const lane = (name: string) => screen.getByRole('region', { name: new RegExp(`^${name}`) });

const NORTHWIND = summary({ slug: 'northwind', company: 'Northwind Robotics', title: 'Senior EM', stage: 'interviewing', levelName: 'M2', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' }, next: { date: '2027-01-14', label: 'Onsite' } });
const FERROUS = summary({ slug: 'ferrous', company: 'Ferrous Pay', title: 'EM, Payments', stage: 'applied', levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM', status: 'suggested' } });
const QUILL = summary({ slug: 'quill', company: 'Quillmark', stage: 'closed', lesson: 'Practice design deep dives.' });

describe('Roles screen: the board', () => {
  it('shows six lanes with counts and a card per role', async () => {
    api(list([NORTHWIND, FERROUS, QUILL]));
    open();
    expect(await screen.findByText('2 active · 1 closed')).toBeInTheDocument();
    for (const name of ['Researching 0', 'Applied 1', 'Screening 0', 'Interviewing 1', 'Offer 0', 'Closed 1']) expect(screen.getByRole('region', { name })).toBeInTheDocument();
    const interviewing = lane('Interviewing');
    expect(within(interviewing).getByRole('link', { name: 'Northwind Robotics' })).toHaveAttribute('href', '/roles/northwind');
    expect(interviewing).toHaveTextContent('Senior EM');
    expect(interviewing).toHaveTextContent('M2 → Senior EM ✓');
    expect(interviewing).toHaveTextContent(/Onsite Jan 14/);
    expect(lane('Applied')).toHaveTextContent('EM II → Senior EM · unconfirmed');
    expect(lane('Closed')).toHaveTextContent('Lesson: Practice design deep dives.');
    expect(within(lane('Offer')).getByText('None yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add role' })).toHaveAttribute('href', '/roles/new');
    expect(screen.getByRole('link', { name: 'Compare offers' })).toHaveAttribute('href', '/offers');
  });

  it('invites the first role, names unreadable files and shows a status passed in', async () => {
    api(list([], { issues: [{ file: '/lib/roles/x/role.yaml', field: 'title', message: 'Required.' }] }));
    open({ status: 'Archived Acme.' });
    expect(await screen.findByText("Add the first role you're pursuing.")).toBeInTheDocument();
    expect(screen.getByText('/lib/roles/x/role.yaml: title: Required.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Archived Acme.');
  });

  it('points to Settings when no library folder is chosen', async () => {
    api(list([], { library: false }));
    open();
    expect(await screen.findByText('Choose a library folder in Settings to keep your roles.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add role' })).not.toBeInTheDocument();
  });
});

describe('Roles screen: moving a role', () => {
  it('moves a card with its stage select and announces it', async () => {
    const calls = api(list([FERROUS]));
    const { user } = open();
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Stage for Ferrous Pay' }), 'Screening');
    expect(await within(lane('Screening')).findByRole('link', { name: 'Ferrous Pay' })).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PUT')).toMatchObject({ url: '/api/roles/ferrous/stage', body: { stage: 'screening' } });
    expect(screen.getByRole('status')).toHaveTextContent('Moved Ferrous Pay to Screening.');
  });

  it('moves a card dropped on another lane', async () => {
    const calls = api(list([FERROUS]));
    open();
    const card = (await screen.findByRole('link', { name: 'Ferrous Pay' })).closest('li')!;
    const data = new Map<string, string>();
    const dataTransfer = { setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? '', effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragOver(lane('Offer'), { dataTransfer });
    fireEvent.drop(lane('Offer'), { dataTransfer });
    expect(await within(lane('Offer')).findByRole('link', { name: 'Ferrous Pay' })).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ stage: 'offer' });
  });

  it('keeps the card and shows the message when the move fails', async () => {
    api(list([FERROUS]), { failStage: true });
    const { user } = open();
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Stage for Ferrous Pay' }), 'Screening');
    expect(await screen.findByText('Fix role.yaml first.')).toBeInTheDocument();
    expect(within(lane('Applied')).getByRole('link', { name: 'Ferrous Pay' })).toBeInTheDocument();
  });
});

describe('Roles screen: archived roles', () => {
  it('hides archived roles until "Show archived", and restores one', async () => {
    const calls = api(list([FERROUS, summary({ slug: 'old', company: 'Old Co', archived: true })]));
    const { user } = open();
    await screen.findByRole('link', { name: 'Ferrous Pay' });
    expect(screen.queryByText('Old Co')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show archived (1)' }));
    const archived = screen.getByRole('region', { name: 'Archived roles' });
    await user.click(within(archived).getByRole('button', { name: 'Restore Old Co' }));
    expect(calls.find((c) => c.method === 'PUT')).toMatchObject({ url: '/api/roles/old/archived', body: { archived: false } });
    expect(await within(lane('Applied')).findByRole('link', { name: 'Old Co' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Restored Old Co.');
  });
});

describe('Roles screen: readiness from the plan', () => {
  const row = (layer: string, label: ReadinessView['label'], mean: number | null) => ({ layer, layerName: layer, round: null, category: 'behavioral', categoryName: 'Behavioral', target: 3, mean, sessions: mean === null ? 0 : 2, label });

  function withPlan(rows: ReadinessView[]) {
    stubFetch((call: Call) => {
      if (call.url === '/api/roles') return { body: list([NORTHWIND, FERROUS]) };
      if (call.url === '/api/plan') return { body: planView({ plan: planBody({ readiness: rows }) }) };
      return undefined;
    });
  }

  it('labels a role in the plan with its weakest readiness, the number on hover, and the foundation above the board', async () => {
    withPlan([row('northwind', 'on-track', 3.5), row('northwind', 'almost', 2.6), row('foundation', 'needs-work', 1.8)]);
    open();
    const card = (await screen.findByRole('link', { name: 'Northwind Robotics' })).closest('li')!;
    const label = await within(card).findByRole('button', { name: 'Almost there' });
    expect(label).toHaveAttribute('title', '2.6 of 5 (target 3) from 2 graded sessions');
    expect(within(screen.getByRole('link', { name: 'Ferrous Pay' }).closest('li')!).queryByRole('button')).toBeNull();
    const foundation = screen.getByText(/^Foundation readiness/);
    expect(within(foundation).getByRole('button', { name: 'Needs work' })).toBeInTheDocument();
    expect(within(foundation).getByRole('link', { name: 'Open plan' })).toHaveAttribute('href', '/plan');
  });

  it('shows no readiness without a plan', async () => {
    api(list([NORTHWIND]));
    open();
    await screen.findByRole('link', { name: 'Northwind Robotics' });
    expect(screen.queryByText(/^Foundation readiness/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Almost there|Needs work|On track|Not measured/ })).toBeNull();
  });
});

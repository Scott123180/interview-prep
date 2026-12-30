import { screen, within } from '@testing-library/react';
import type { OffersView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { FERROUS, NORTHWIND, offersView } from './fixtures.ts';
import { OffersScreen } from './OffersScreen.tsx';

function api(view: OffersView, writes: (call: Call) => Reply | undefined = () => undefined) {
  return stubFetch((call) => (call.url === '/api/offers' && call.method === 'GET' ? { body: view } : writes(call)));
}
const open = () => renderRoute('/offers', '/offers', <OffersScreen />);
const row = (table: HTMLElement, name: string) => within(table).getByRole('row', { name: new RegExp(`^${name}`) });

describe('Offers: the comparison (US1)', () => {
  it('shows the offers side by side with the wireframe values', async () => {
    api(offersView());
    open();
    const table = await screen.findByRole('table', { name: 'Your offers side by side' });
    expect(screen.getByRole('heading', { level: 1, name: 'Offers' })).toBeInTheDocument();
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Ferrous · EM II', 'Northwind · Senior EM']);
    expect(within(table).getByRole('link', { name: 'Ferrous · EM II' })).toHaveAttribute('href', '/roles/ferrous');
    expect(row(table, 'Level on your scale')).toHaveTextContent('EM (asked for Senior EM)');
    expect(row(table, 'Base')).toHaveTextContent('230,000245,000');
    expect(row(table, 'Bonus target')).toHaveTextContent('10%15%');
    expect(row(table, 'Equity')).toHaveTextContent('0.08% options · strike 4.10');
    expect(row(table, 'Equity')).toHaveTextContent('600,000 RSU4-yr vest · 1-yr cliff');
    expect(row(table, 'Sign-on')).toHaveTextContent('—40,000');
    expect(row(table, 'Year 1 total')).toHaveTextContent('253,000 + options471,750');
    expect(row(table, 'Team')).toHaveTextContent('Payments core, 9Autonomy platform, 14 · team match still to come');
    expect(row(table, 'Decide by')).toHaveTextContent('Jan 24 · 6 days leftJan 30 · 12 days left');
    expect(within(table).queryByRole('row', { name: /^Where you work/ })).toBeNull();
    expect(within(table).getByRole('link', { name: 'Edit Ferrous offer' })).toHaveAttribute('href', '/offers/ferrous/edit');
    expect(screen.getByText(/Offer terms stay in your library folder\. They go to the fake provider only when/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveAttribute('href', '/inbox');
    expect(screen.getByRole('link', { name: 'Practice the negotiation' })).toHaveAttribute('href', '/coach?mode=offers');
  });

  it('shows currency codes and a note when currencies are mixed, and where you work when given', async () => {
    api(offersView({ mixedCurrencies: true, open: [{ ...FERROUS, offer: { ...FERROUS.offer, currency: 'EUR', work: 'remote' } }, NORTHWIND] }));
    open();
    const table = await screen.findByRole('table');
    expect(row(table, 'Base')).toHaveTextContent('230,000 EUR245,000 USD');
    expect(row(table, 'Where you work')).toHaveTextContent('Remote—');
    expect(screen.getByText("Totals are in each offer's currency and are not converted.")).toBeInTheDocument();
  });

  it('lists roles at the offer stage without an offer, and adds an offer for a chosen role', async () => {
    api(offersView({ missing: [{ slug: 'kestrel', company: 'Kestrel Health', title: 'Staff SWE' }], roles: [{ slug: 'kestrel', name: 'Kestrel Health · Staff SWE' }, { slug: 'quill', name: 'Quillmark · EM' }] }));
    const { user } = open();
    const missing = await screen.findByRole('region', { name: 'Roles at the offer stage' });
    expect(within(missing).getByRole('link', { name: 'Add the offer' })).toHaveAttribute('href', '/offers/kestrel/edit');
    await user.selectOptions(screen.getByLabelText('Add an offer for'), 'quill');
    await user.click(screen.getByRole('button', { name: 'Add offer' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/offers/quill/edit');
  });

  it('invites the first offer, names unreadable files, and asks for a library', async () => {
    api(offersView({ open: [], steps: [], roles: [{ slug: 'quill', name: 'Quillmark · EM' }], issues: [{ file: '/lib/offers/x.yaml', field: 'base', message: 'Use 0 or more.' }] }));
    open();
    expect(await screen.findByText('No offers yet. Add one for a role, or paste an offer letter into the Inbox.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add offer' })).toHaveClass('button-primary');
    expect(screen.getByText('/lib/offers/x.yaml: base: Use 0 or more.')).toBeInTheDocument();
    expect(screen.getByText('Add offers to get next steps.')).toBeInTheDocument();
  });

  it('points to Settings without a library', async () => {
    api(offersView({ library: false, open: [], steps: [] }));
    open();
    expect(await screen.findByText(/Choose a library folder in Settings first/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add offer' })).toBeNull();
  });
});

describe('Offers: priorities and next steps (US2)', () => {
  it('saves a priority on press and puts it back with an alert when saving fails', async () => {
    let fail = false;
    const calls = api(offersView(), (call) => (call.url === '/api/priorities' ? (fail ? { status: 409, body: { error: { code: 'no_library', message: 'Choose a library folder first.' } } } : { body: { priorities: (call.body as { priorities: string[] }).priorities } }) : undefined));
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'What matters to you' });
    expect(within(card).getByRole('button', { name: 'Scope' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(card).getByRole('button', { name: 'Cash' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(within(card).getByRole('button', { name: 'Cash' }));
    expect(within(card).getByRole('button', { name: 'Cash' })).toHaveAttribute('aria-pressed', 'true');
    expect(calls.find((c) => c.url === '/api/priorities')!.body).toEqual({ priorities: ['scope', 'team', 'cash', 'equity'] });
    expect(within(card).getByText('The coach weighs offers against these, not just money.')).toBeInTheDocument();
    fail = true;
    await user.click(within(card).getByRole('button', { name: 'Team' }));
    expect(await within(card).findByRole('alert')).toHaveTextContent('Choose a library folder first.');
    expect(within(card).getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lists the next steps, each opening the coach about that offer', async () => {
    api(offersView());
    open();
    const card = await screen.findByRole('region', { name: 'Negotiation coach' });
    expect(within(card).getAllByRole('listitem').map((li) => li.firstChild?.textContent)).toEqual([
      'Ferrous decides first (Jan 24): ask for more time to weigh Northwind', 'Counter Ferrous on level, not just base', 'Northwind team match: questions for each team',
    ]);
    expect(within(card).getByRole('link', { name: 'Draft email: Ferrous' })).toHaveAttribute('href', '/coach?mode=offers&offer=ferrous&from=draft');
    expect(within(card).getByRole('link', { name: 'Role-play the call: Ferrous' })).toHaveAttribute('href', '/coach?mode=offers&offer=ferrous&from=roleplay');
    expect(within(card).getByRole('link', { name: 'Open: Northwind' })).toHaveAttribute('href', '/coach?mode=offers&offer=northwind&from=team');
  });
});

describe('Offers: decided (US5)', () => {
  it('lists decided offers and reopens one', async () => {
    const calls = api(offersView({ open: [NORTHWIND], decided: [{ ...FERROUS, offer: { ...FERROUS.offer, status: 'declined' }, reason: 'declined' }, { ...NORTHWIND, role: { ...NORTHWIND.role, slug: 'old', company: 'Old Co', archived: true }, head: 'Old Co · EM', reason: 'archived' }] }),
      (call) => (call.method === 'PUT' && call.url === '/api/offers/ferrous/status' ? { body: FERROUS.offer } : undefined));
    const { user } = open();
    const decided = await screen.findByRole('region', { name: 'Decided offers' });
    expect(decided).toHaveTextContent('Ferrous · EM II · Declined');
    expect(decided).toHaveTextContent('Old Co · EM · Role archived');
    expect(within(decided).getAllByRole('button', { name: /^Reopen/ })).toHaveLength(1);
    await user.click(within(decided).getByRole('button', { name: 'Reopen Ferrous · EM II' }));
    expect(calls.find((c) => c.url === '/api/offers/ferrous/status')!.body).toEqual({ status: 'open' });
    expect(await screen.findByRole('status')).toHaveTextContent('Reopened Ferrous · EM II.');
  });
});

import { screen } from '@testing-library/react';
import type { OfferForm } from '@interview-prep/shared';
import { describe, expect, it, vi } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { AI, FERROUS, FERROUS_ROLE } from './fixtures.ts';
import { OfferFormScreen } from './OfferFormScreen.tsx';

const TRACK = { id: 'em' as const, name: 'Engineering management', levels: [{ id: 'em', name: 'EM', summary: '' }, { id: 'senior_em', name: 'Senior EM', summary: '' }] };
const form = (offer: OfferForm['offer']): OfferForm => ({ offer, role: FERROUS_ROLE, track: TRACK, coach: AI });

function api(answer: OfferForm, writes: (call: Call) => Reply | undefined = () => undefined) {
  return stubFetch((call) => (call.method === 'GET' && call.url === '/api/offers/ferrous' ? { body: answer } : writes(call)));
}
const open = () => renderRoute('/offers/ferrous/edit', '/offers/:role/edit', <OfferFormScreen />);

describe('Offer form', () => {
  it('starts a new offer from the role and saves it, returning to Offers', async () => {
    const calls = api(form(null), (call) => (call.method === 'PUT' ? { status: 201, body: FERROUS.offer } : undefined));
    const { user } = open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Offer: Ferrous · EM, Payments' })).toBeInTheDocument();
    expect(screen.getByLabelText('Their level name')).toHaveValue('EM II');
    expect(screen.getByLabelText('Level on your scale')).toHaveValue('senior_em');
    expect(screen.queryByLabelText('Grant value')).toBeNull();
    expect(screen.getByText('Offer terms stay in your library folder. They go to the fake provider only when you talk to the coach with Offers turned on.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete offer' })).toBeNull();
    await user.type(screen.getByLabelText('Base'), '230,000');
    await user.click(screen.getByRole('radio', { name: 'Options' }));
    await user.type(screen.getByLabelText('Percent of company'), '0.08');
    await user.type(screen.getByLabelText('Strike price'), '4.10');
    await user.click(screen.getByRole('checkbox', { name: 'Team match still to come' }));
    await user.click(screen.getByRole('button', { name: 'Save offer' }));
    expect(calls.find((c) => c.method === 'PUT')!.body).toMatchObject({ base: 230000, equity: { kind: 'options', percent: 0.08, strike: 4.1 }, teamMatch: true, level: 'senior_em' });
    expect(screen.getByTestId('location')).toHaveTextContent('/offers');
  });

  it('shows the field errors and saves nothing', async () => {
    const calls = api(form(null));
    const { user } = open();
    await user.type(await screen.findByLabelText('Base'), '-1');
    await user.click(screen.getByRole('radio', { name: 'RSUs' }));
    await user.click(screen.getByRole('button', { name: 'Save offer' }));
    expect(screen.getByLabelText('Base')).toHaveAccessibleDescription('Use 0 or more.');
    expect(screen.getByLabelText('Grant value')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Fix the highlighted fields; nothing was saved.');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('shows server field errors', async () => {
    api(form(FERROUS.offer), (call) => (call.method === 'PUT' ? { status: 422, body: { error: { code: 'validation_failed', message: 'Fix the highlighted fields; nothing was saved.', fields: [{ field: 'equity.strike', message: 'That strike price is too high.' }] } } } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Save offer' }));
    expect(await screen.findByText('That strike price is too high.')).toBeInTheDocument();
  });

  it('edits an existing offer and deletes it after confirming', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const calls = api(form(FERROUS.offer), (call) => (call.method === 'DELETE' ? { body: { deleted: 'ferrous' } } : undefined));
    const { user } = open();
    expect(await screen.findByLabelText('Base')).toHaveValue('230000');
    expect(screen.getByRole('radio', { name: 'Options' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Delete offer' }));
    expect(window.confirm).toHaveBeenCalledWith('Delete the Ferrous offer? Its file is removed from your library.');
    expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/offers/ferrous')).toBe(true);
    expect(screen.getByTestId('location')).toHaveTextContent('/offers');
  });
});

import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { picksView } from './fixtures.ts';
import { PickCard } from './PickCard.tsx';
import { usePicks } from './usePicks.ts';

afterEach(() => vi.unstubAllGlobals());

function Harness() {
  const picks = usePicks();
  if (picks.state.kind !== 'ok') return <p>Loading…</p>;
  return <PickCard view={picks.state.data} busy={picks.busy} actionError={picks.actionError} onNotToday={picks.notToday} onRetry={picks.retry} />;
}

const open = () => renderRoute('/today', '/today', <Harness />);
const card = () => screen.getByRole('region', { name: "Coach's pick" });

describe('PickCard with usePicks', () => {
  it('shows the pick’s role, what it counts toward, its facts and reasons, and Start to Practice', async () => {
    stubFetch(() => ({ body: picksView() }));
    open();
    expect(await screen.findByRole('heading', { name: 'Pitch run' })).toBeInTheDocument();
    expect(card()).toHaveTextContent('for Kestrel Health');
    expect(card()).toHaveTextContent('also counts toward Foundation');
    expect(card()).toHaveTextContent('From your plan');
    expect(card()).toHaveTextContent('Mock · 30 min');
    expect(within(card()).getByRole('listitem')).toHaveTextContent('Reason for item:i1.');
    expect(within(card()).getByRole('link', { name: 'Start: Pitch run' })).toHaveAttribute('href', '/practice?role=kestrel&round=&type=behavioral');
    expect(card()).toHaveTextContent('Reasons by the coach (Claude · claude-opus-5-5 · medium) from these facts only.');
  });

  it('offers Solve on your own for a coding drill (036)', async () => {
    stubFetch(() => ({ body: picksView({ pick: { ...picksView().pick!, title: 'Graphs drill', solo: '/practice?tab=solve' } }) }));
    open();
    expect(await screen.findByRole('link', { name: 'Solve on your own: Graphs drill' })).toHaveAttribute('href', '/practice?tab=solve');
    expect(screen.getByRole('link', { name: 'Start: Graphs drill' })).toBeInTheDocument();
  });

  it('asks for the wording when the picks are pending, showing the writing status meanwhile', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const calls = stubFetch((call) => (call.method === 'GET' ? { body: picksView({ wording: 'pending' }) } : { body: picksView({ pick: { ...picksView().pick!, reasons: ['Worded.'] } }), gate }));
    open();
    expect(await screen.findByRole('status')).toHaveTextContent('Your coach is writing today’s reasons…');
    release();
    expect(await screen.findByText('Worded.')).toBeInTheDocument();
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual(['GET /api/picks', 'POST /api/picks/refresh']);
    expect(calls[1]!.body).toEqual({ force: false });
  });

  it('shows the plain reasons with the failure and Try again forces a new wording', async () => {
    const calls = stubFetch((call) => (call.method === 'GET' ? { body: picksView({ wording: 'template', failure: 'The fake provider isn’t signed in.' }) } : { body: picksView() }));
    const { user } = open();
    expect(await screen.findByText('The coach couldn’t word today’s reasons, so these are the plain ones.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/Reasons by the coach/)).toBeInTheDocument();
    expect(calls[1]).toMatchObject({ method: 'POST', url: '/api/picks/refresh', body: { force: true } });
  });

  it('keeps the plain reasons when the wording request fails', async () => {
    stubFetch((call) => (call.method === 'GET' ? { body: picksView({ wording: 'pending' }) } : { status: 500, body: { error: { code: 'internal_error', message: 'Boom.' } } }));
    open();
    expect(await screen.findByText('Boom.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pitch run' })).toBeInTheDocument();
  });

  it('sets the pick aside and shows the next one', async () => {
    const calls = stubFetch((call) => (call.method === 'GET' ? { body: picksView() } : { body: picksView({ pick: picksView().alternates[0]!, alternates: [], setAside: 1 }) }));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Not today: Pitch run' }));
    expect(await screen.findByRole('heading', { name: 'Story drill' })).toBeInTheDocument();
    expect(card()).toHaveTextContent('Foundation');
    expect(calls[1]).toMatchObject({ method: 'POST', url: '/api/picks/not-today', body: { key: 'item:i1' } });
  });

  it('says when no plan exists, and when every pick was set aside', async () => {
    stubFetch(() => ({ body: picksView({ hasPlan: false, pick: null, alternates: [] }) }));
    open();
    expect(await screen.findByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  });

  it('says there are no more picks today after setting all aside', async () => {
    stubFetch(() => ({ body: picksView({ pick: null, alternates: [], setAside: 3 }) }));
    open();
    expect(await screen.findByText('No more picks today.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all options' })).toHaveAttribute('href', '/practice?tab=all');
  });

  it('shows a failed Not today as an alert and keeps the pick', async () => {
    stubFetch((call) => (call.method === 'GET' ? { body: picksView() } : { status: 404, body: { error: { code: 'not_found', message: 'That pick is no longer offered.' } } }));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Not today: Pitch run' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That pick is no longer offered.');
    expect(screen.getByRole('heading', { name: 'Pitch run' })).toBeInTheDocument();
  });
});

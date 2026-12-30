import type { LoopView } from '@interview-prep/shared';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionView } from './fixtures.ts';
import { LiveSessionScreen } from './LiveSessionScreen.tsx';
import { renderAt, stubApi } from './testing.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const LOOP = 'x-loop';
const round = (number: number, name: string, status: LoopView['rounds'][number]['status']) => ({
  number, name, type: { id: 'behavioral', name: 'Behavioral' }, persona: { id: 'bar-raiser', name: 'Bar raiser' }, minutes: 45, session: status === 'not-started' ? null : `s-${number}`, status, report: null, gradable: false,
});
const loopView = (over: Partial<LoopView> = {}): LoopView => ({
  id: LOOP, file: '/lib/loops/x-loop.yaml', title: 'Senior EM loop', role: null, level: { id: 'senior_em', name: 'Senior EM' }, createdAt: '2026-12-30T09:00:00.000Z',
  rounds: [round(1, 'Recruiter screen', 'completed'), round(2, 'Hiring manager', 'not-started')], next: 2, running: null, finished: false, debrief: null, ...over,
});
const q1 = { speaker: 'interviewer', kind: 'question', question: 1, text: 'Hello?' } as const;
const roundView = (number: number, over: Parameters<typeof sessionView>[0] = {}) =>
  sessionView({ id: `s-${number}`, setup: { ...sessionView().setup, loop: { id: LOOP, round: number, of: 2 } }, questionNumber: 1, transcript: [q1], ...over });

function api(session: ReturnType<typeof roundView>, loop: LoopView, next?: { status: number; body: unknown }) {
  return stubApi((call) => {
    if (call.method === 'GET' && call.url === `/api/sessions/${session.id}`) return { body: session };
    if (call.method === 'GET' && call.url === `/api/loops/${LOOP}`) return { body: loop };
    if (call.method === 'POST' && call.url === `/api/loops/${LOOP}/next`) return next;
    if (call.url.endsWith('/end')) return { body: { ...session, status: 'ended-early', phase: 'done' } };
    if (call.url.endsWith('/turns')) return { lines: [{ type: 'done', session: { ...session, phase: 'answer' } }] };
    return undefined;
  });
}

const open = (id: string) => renderAt(`/live/${id}`, '/live/:id', <LiveSessionScreen />, userEvent.setup());

describe('a loop round on the live screen', () => {
  it('shows Loop round N of M in the header', async () => {
    api(roundView(1, { phase: 'answer' }), loopView());
    open('s-1');
    expect(await screen.findByText('Loop round 1 of 2 · Question 1 of 3')).toBeInTheDocument();
  });

  it('offers the next round first once a round ended, with the loop overview and this round’s feedback', async () => {
    api(roundView(1, { status: 'completed', phase: 'done' }), loopView());
    open('s-1');
    expect(await screen.findByText('Round 1 of 2 done.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Start round 2: Hiring manager' })).toHaveClass('button-primary');
    expect(screen.getByRole('link', { name: 'Loop overview' })).toHaveAttribute('href', `/loops/${LOOP}`);
    expect(screen.getByRole('link', { name: "See this round's feedback" })).toHaveAttribute('href', '/feedback/s-1');
    expect(screen.queryByRole('link', { name: 'See your feedback' })).toBeNull();
  });

  it('starts the next round and opens it', async () => {
    const { calls } = api(roundView(1, { status: 'completed', phase: 'done' }), loopView(), { status: 201, body: { loop: loopView({ running: 2, next: null }), session: roundView(2) } });
    const { user } = open('s-1');
    await user.click(await screen.findByRole('button', { name: 'Start round 2: Hiring manager' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/live/s-2'));
    expect(calls.some((c) => c.method === 'POST' && c.url === `/api/loops/${LOOP}/next`)).toBe(true);
  });

  it('shows a refusal to start the next round', async () => {
    api(roundView(1, { status: 'completed', phase: 'done' }), loopView(), { status: 409, body: { error: { code: 'round_running', message: 'Round 2 of this loop is still running. End it first.' } } });
    const { user } = open('s-1');
    await user.click(await screen.findByRole('button', { name: 'Start round 2: Hiring manager' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Round 2 of this loop is still running.');
  });

  it('says the loop is complete after the last round, with the loop report as the main action', async () => {
    const finished = loopView({ rounds: [round(1, 'Recruiter screen', 'completed'), round(2, 'Hiring manager', 'completed')], next: null, finished: true });
    api(roundView(2, { status: 'completed', phase: 'done' }), finished);
    open('s-2');
    expect(await screen.findByText('Loop complete.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'See the loop report' })).toHaveAttribute('href', `/loops/${LOOP}`);
  });

  it('stays on the screen when a loop round is ended with End', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    api(roundView(1, { phase: 'answer' }), loopView());
    const user = userEvent.setup();
    renderAt('/live/s-1', '/live/:id', <LiveSessionScreen />, user);
    await user.click(await screen.findByRole('button', { name: 'End interview' }));
    expect(await screen.findByText('Round 1 of 2 done.')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/live/s-1');
  });
});

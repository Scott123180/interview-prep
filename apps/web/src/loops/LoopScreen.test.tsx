import type { LoopRoundView, LoopView } from '@interview-prep/shared';
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { feedbackView } from '../feedback/fixtures.ts';
import { sessionView } from '../practice/fixtures.ts';
import { renderAt, stubApi } from '../practice/testing.tsx';
import { LoopScreen } from './LoopScreen.tsx';

afterEach(() => vi.unstubAllGlobals());

const ID = 'x-loop';
const round = (number: number, name: string, status: LoopRoundView['status'], report: LoopRoundView['report'] = null): LoopRoundView => ({
  number, name, type: { id: 'behavioral', name: 'Behavioral' }, persona: { id: 'bar-raiser', name: 'Bar raiser' }, minutes: 45, session: status === 'not-started' ? null : `s-${number}`, status, report, gradable: status !== 'not-started' && status !== 'active' && report === null,
});
const loop = (over: Partial<LoopView> = {}): LoopView => ({
  id: ID, file: '/lib/loops/x-loop.yaml', title: 'Northwind Robotics · Senior EM loop', role: { slug: 'northwind', name: 'Northwind Robotics' }, level: { id: 'senior_em', name: 'Senior EM' },
  createdAt: '2026-12-30T09:00:00.000Z', rounds: [round(1, 'Values', 'completed'), round(2, 'System design', 'not-started')], next: 2, running: null, finished: false, debrief: null, ...over,
});
const open = () => renderAt(`/loops/${ID}`, '/loops/:id', <LoopScreen />);
const rows = () => within(screen.getByRole('list', { name: 'Rounds' })).getAllByRole('listitem');

describe('Loop screen', () => {
  it('lists the rounds with status and links, and offers the next round first', async () => {
    stubApi(undefined, { [`/api/loops/${ID}`]: loop() });
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Robotics · Senior EM loop' })).toBeInTheDocument();
    expect(screen.getByText(/Created Dec 30, 2026 · Senior EM/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Northwind Robotics' })).toHaveAttribute('href', '/roles/northwind');
    expect(screen.getByText(/count toward readiness for Northwind Robotics's rounds/)).toBeInTheDocument();
    expect(rows()[0]).toHaveTextContent('Round 1 · ValuesBehavioral · Bar raiser · 45 minComplete');
    expect(within(rows()[0]!).getByRole('link', { name: 'Feedback' })).toHaveAttribute('href', '/feedback/s-1');
    expect(within(rows()[0]!).getByRole('link', { name: 'Session' })).toHaveAttribute('href', '/history/s-1');
    expect(rows()[1]).toHaveTextContent('Not started');
    expect(within(rows()[1]!).queryByRole('link')).toBeNull();
    expect(screen.getByRole('button', { name: 'Start round 2: System design' })).toHaveClass('button-primary');
    expect(screen.queryByRole('button', { name: 'Grade the loop' })).toBeNull();
  });

  it('offers Rejoin while a round runs', async () => {
    stubApi(undefined, { [`/api/loops/${ID}`]: loop({ rounds: [round(1, 'Values', 'active'), round(2, 'System design', 'not-started')], running: 1 }) });
    open();
    expect(await screen.findByRole('link', { name: 'Rejoin round 1' })).toHaveAttribute('href', '/live/s-1');
    expect(screen.queryByRole('button', { name: /Start round/ })).toBeNull();
  });

  it('starts the next round and opens it', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 201, body: { loop: loop({ running: 2, next: null }), session: sessionView({ id: 's-2' }) } } : undefined), { [`/api/loops/${ID}`]: loop() });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Start round 2: System design' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/live/s-2'));
  });

  it('grades the ungraded rounds one after another, then shows the reports', async () => {
    const finished = loop({ rounds: [round(1, 'Values', 'completed'), round(2, 'System design', 'ended-early')], next: null, finished: true });
    const graded = loop({
      rounds: [round(1, 'Values', 'completed', { signal: 'hire', score: 3.8 }), round(2, 'System design', 'ended-early', { signal: 'lean-no', score: 2.6 })],
      next: null, finished: true, debrief: { signal: 'lean-no', strongest: 1, weakest: 2 },
    });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let gradedYet = false;
    const { calls } = stubApi((call) => {
      if (call.method === 'GET' && call.url === `/api/loops/${ID}`) return { body: gradedYet ? graded : finished };
      if (call.url === '/api/sessions/s-1/feedback') return { lines: [{ type: 'step', step: 'preparing' }, { type: 'done', feedback: feedbackView() }], gate };
      if (call.url === '/api/sessions/s-2/feedback') {
        gradedYet = true;
        return { lines: [{ type: 'done', feedback: feedbackView() }] };
      }
      return undefined;
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Grade the loop' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Grading round 1 of 2: Values…');
    release();
    await waitFor(() => expect(screen.getByText('Loop signal (practice estimate): Lean no')).toBeInTheDocument());
    expect(calls.filter((c) => c.method === 'POST').map((c) => c.url)).toEqual(['/api/sessions/s-1/feedback', '/api/sessions/s-2/feedback']);
    expect(rows()[0]).toHaveTextContent('Hire · score 3.8 / 5');
    expect(screen.getByText('Strongest: Round 1 · Values (3.8)')).toBeInTheDocument();
    expect(screen.getByText('Weakest: Round 2 · System design (2.6)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Grade the loop' })).toBeNull();
  });

  it('names a round once when it is both the strongest and the weakest', async () => {
    const one = loop({ rounds: [round(1, 'Values', 'completed', { signal: 'hire', score: 3.5 })], next: null, finished: true, debrief: { signal: 'hire', strongest: 1, weakest: 1 } });
    stubApi(undefined, { [`/api/loops/${ID}`]: one });
    open();
    expect(await screen.findByText('Strongest: Round 1 · Values (3.5)')).toBeInTheDocument();
    expect(screen.queryByText(/^Weakest/)).toBeNull();
  });

  it('says a round ended before any answer has nothing to grade, and offers no grading for it', async () => {
    const done = loop({ rounds: [round(1, 'Values', 'completed', { signal: 'hire', score: 3.5 }), { ...round(2, 'System design', 'ended-early'), gradable: false }], next: null, finished: true, debrief: { signal: 'hire', strongest: 1, weakest: 1 } });
    stubApi(undefined, { [`/api/loops/${ID}`]: done });
    open();
    expect(await screen.findByText('Loop signal (practice estimate): Hire')).toBeInTheDocument();
    expect(rows()[1]).toHaveTextContent('Ended early Nothing to grade');
    expect(screen.queryByRole('button', { name: 'Grade the loop' })).toBeNull();
  });

  it('stops at a failed grade with its message and Try again', async () => {
    const finished = loop({ rounds: [round(1, 'Values', 'completed'), round(2, 'System design', 'completed')], next: null, finished: true });
    const failed = feedbackView();
    const { calls } = stubApi((call) => {
      if (call.url === '/api/sessions/s-1/feedback') return { lines: [{ type: 'failure', failure: { kind: 'timeout', message: 'The grader timed out.' }, feedback: failed }] };
      return undefined;
    }, { [`/api/loops/${ID}`]: finished });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Grade the loop' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The grader timed out.');
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(calls.filter((c) => c.method === 'POST')).toHaveLength(2));
  });

  it('names the file and field of a loop file that cannot be read', async () => {
    stubApi((call) => (call.url === `/api/loops/${ID}` ? { status: 422, body: { error: { code: 'validation_failed', message: '/lib/loops/x-loop.yaml: rounds.0.type: Required' } } } : undefined));
    open();
    expect(await screen.findByRole('heading', { name: 'This loop cannot be read' })).toBeInTheDocument();
    expect(screen.getByText('/lib/loops/x-loop.yaml: rounds.0.type: Required')).toBeInTheDocument();
  });

  it('says when the loop does not exist', async () => {
    stubApi((call) => (call.url === `/api/loops/${ID}` ? { status: 404, body: { error: { code: 'not_found', message: `There is no loop "${ID}".` } } } : undefined));
    open();
    expect(await screen.findByRole('heading', { name: 'Loop not found' })).toBeInTheDocument();
    expect(screen.getByText(`There is no loop "${ID}".`)).toBeInTheDocument();
  });
});

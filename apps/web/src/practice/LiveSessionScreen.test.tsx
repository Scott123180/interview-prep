import type { SessionView } from '@interview-prep/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionView } from './fixtures.ts';
import { LiveSessionScreen } from './LiveSessionScreen.tsx';
import { type Call, type Reply, renderAt, stubApi } from './testing.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const q1 = { speaker: 'interviewer', kind: 'question', question: 1, text: 'Hello. Tell me about a conflict.' } as const;
const asking = sessionView({ phase: 'answer', questionNumber: 1, transcript: [q1] });

/** A turn reply streaming `text` then `done` with `session`. */
const turnReply = (text: string, session: SessionView, gate?: Promise<void>): Reply => ({ lines: [{ type: 'text', text }, { type: 'done', session }], gate });

function api(routes: { get?: SessionView | (() => SessionView); turn?: (call: Call) => Reply; other?: (call: Call) => Reply | undefined }) {
  return stubApi((call) => {
    if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: typeof routes.get === 'function' ? routes.get() : routes.get };
    if (call.url.endsWith('/turns') && routes.turn) return routes.turn(call);
    return routes.other?.(call);
  });
}

const open = (user = userEvent.setup()) => renderAt('/live/s-1', '/live/:id', <LiveSessionScreen />, user);

describe('Live session screen', () => {
  it('names the role a role session is for (011)', async () => {
    const labels = { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager', role: 'Northwind Robotics' };
    api({ get: sessionView({ labels }), turn: () => turnReply('Hello.', { ...asking, labels }) });
    open();
    expect(await screen.findByText(/· Senior EM · For Northwind Robotics$/)).toBeInTheDocument();
  });

  it('starts the opening turn by itself and streams it under a focused header', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { calls } = api({ get: sessionView(), turn: () => turnReply('Hello. Tell me about a conflict.', asking, gate) });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Behavioral · Hiring manager' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(await screen.findByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeDisabled();
    release();
    expect(await screen.findByText('Question 1 of 3')).toBeInTheDocument();
    expect(screen.getByText('Interviewer: Hello. Tell me about a conflict.')).toHaveAttribute('role', 'status');
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeEnabled();
    expect(calls.filter((c) => c.url.endsWith('/turns'))).toEqual([expect.objectContaining({ body: {} })]);
  });

  it('sends an answer with the button and shows the follow-up, keeping the question number', async () => {
    const followUp = { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why?' } as const;
    const after = sessionView({ phase: 'answer', questionNumber: 1, followUpsAsked: 1, transcript: [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'I listened.' }, followUp] });
    const { calls } = api({ get: asking, turn: () => turnReply('Why?', after) });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'I listened.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    expect(await screen.findByText('Interviewer (follow-up)')).toBeInTheDocument();
    expect(screen.getByText('Question 1 of 3')).toBeInTheDocument();
    expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'I listened.' });
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('');
  });

  it('sends with Ctrl+Enter', async () => {
    const { calls } = api({ get: asking, turn: () => turnReply('Next?', asking) });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Typed{Control>}{Enter}{/Control}');
    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'Typed' }));
  });

  it('shows Interview complete and the session link after the closing', async () => {
    const done = sessionView({ status: 'completed', phase: 'done', questionNumber: 1, transcript: [q1] });
    api({ get: done });
    open();

    expect(await screen.findByText('Interview complete.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See your feedback' })).toHaveAttribute('href', '/feedback/s-1');
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).toBeNull();
  });

  it('restores a reloaded session without starting a turn, and keeps the mic for M5', async () => {
    const { calls } = api({ get: sessionView({ ...asking, scratchpad: 'old notes', remainingMs: 600_000 }) });
    open();

    expect(await screen.findByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Scratchpad' })).toHaveValue('old notes');
    expect(screen.getByText('10:00 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Answer by voice' })).toBeDisabled();
    expect(calls.some((c) => c.url.endsWith('/turns'))).toBe(false);
  });

  it('re-reads a session whose reply is still running on the server until it is done', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let busy = true;
    api({ get: () => (busy ? sessionView({ busy: true }) : asking) });
    open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));

    expect(await screen.findByText('The interviewer is replying…')).toBeInTheDocument();
    busy = false;
    await act(async () => void vi.advanceTimersByTime(1000));
    // A generous wait budget: under a fully parallel suite the re-read can take longer than the 1 s default.
    expect(await screen.findByText('Hello. Tell me about a conflict.', undefined, { timeout: 5000 })).toBeInTheDocument();
  });

  it('pauses and resumes', async () => {
    api({ get: asking, other: (call) => (call.url.endsWith('/pause') ? { body: { ...asking, paused: true } } : call.url.endsWith('/resume') ? { body: asking } : undefined) });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeDisabled();
    expect(screen.getByText('Paused. Press Resume to continue.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeEnabled();
  });

  it('ends after confirmation and opens the feedback report, asking it to grade', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { calls } = api({ get: asking, other: (call) => (call.url.endsWith('/end') ? { body: { ...asking, status: 'ended-early', phase: 'done' } } : undefined) });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'End interview' }));
    expect(window.confirm).toHaveBeenCalledWith('End the interview now? Your transcript is saved.');
    expect(calls.some((c) => c.method === 'POST' && c.url.endsWith('/end'))).toBe(true);
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/feedback/s-1'));
    expect(screen.getByTestId('location')).toHaveAttribute('data-state', '{"grade":true}');
  });

  it('marks STAR parts from the answers to the current question and the draft', async () => {
    const answered = sessionView({ ...asking, transcript: [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'The situation was tense.' }] });
    api({ get: answered });
    const { user } = open();

    const star = await screen.findByRole('list', { name: 'STAR' });
    expect(within(star).getByLabelText('Situation: found')).toBeInTheDocument();
    expect(within(star).getByLabelText('Result: not yet')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'As a result we shipped');
    expect(within(star).getByLabelText('Result: found')).toBeInTheDocument();
    expect(screen.getByText('Words in this answer: 5')).toBeInTheDocument();
  });

  it('shows only the word count for open-ended sessions', async () => {
    api({ get: sessionView({ ...asking, setup: { ...asking.setup, type: 'open-ended' } }) });
    open();

    expect(await screen.findByText('Words in this answer: 0')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'STAR' })).toBeNull();
  });

  it('saves the scratchpad shortly after typing stops', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { calls } = api({ get: asking, other: (call) => (call.url.endsWith('/scratchpad') ? { body: { savedAt: '2026-12-21T10:00:00.000Z' } } : undefined) });
    const { user } = open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));

    await user.type(await screen.findByRole('textbox', { name: 'Scratchpad' }), 'note');
    expect(calls.some((c) => c.url.endsWith('/scratchpad'))).toBe(false);
    await act(async () => void vi.advanceTimersByTime(800));
    await waitFor(() => expect(calls.filter((c) => c.url.endsWith('/scratchpad')).map((c) => c.body)).toEqual([{ text: 'note' }]));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('shows a failed turn with its message and retries it', async () => {
    const failing = sessionView({ ...asking, phase: 'interviewer', transcript: [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'Mine.' }] });
    const failure = { kind: 'timeout', message: "The Claude Code CLI didn't answer in time. Try again." } as const;
    let attempt = 0;
    const { calls } = api({
      get: asking,
      turn: () => {
        attempt += 1;
        return attempt === 1 ? { lines: [{ type: 'text', text: 'Partial' }, { type: 'failure', failure, session: { ...failing, failure } }] } : turnReply('Why?', { ...failing, phase: 'answer', transcript: [...failing.transcript, { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why?' }] });
      },
    });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Mine.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("didn't answer in time");
    expect(screen.queryByText('Partial')).toBeNull();
    expect(screen.getAllByText('Mine.')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Why?')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(calls.filter((c) => c.url.endsWith('/turns')).map((c) => c.body)).toEqual([{ answer: 'Mine.' }, {}]);
  });

  it('re-reads the session when a turn stream closes without a final event', async () => {
    let reads = 0;
    api({ get: () => (reads++ === 0 ? sessionView() : asking), turn: () => ({ lines: [{ type: 'text', text: 'Hel' }] }) });
    open();

    expect(await screen.findByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeEnabled();
  });

  it('offers Try again when a turn request fails before the interviewer starts', async () => {
    const waitingTurn = sessionView({ ...asking, phase: 'interviewer', transcript: [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'Mine.' }] });
    let attempt = 0;
    let sent = false;
    const { calls } = api({
      get: () => (sent ? waitingTurn : asking),
      turn: () => {
        attempt += 1;
        sent = true;
        return attempt === 1 ? { status: 500, body: { error: { code: 'internal_error', message: 'Could not save the session.' } } } : turnReply('Why?', { ...asking, transcript: [...waitingTurn.transcript, { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why?' }] });
      },
    });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Mine.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the session.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Why?')).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith('/turns')).map((c) => c.body)).toEqual([{ answer: 'Mine.' }, {}]);
  });

  it('keeps re-reading a running reply after one failed read', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const replies = [sessionView({ busy: true }), undefined, asking];
    const { calls } = stubApi((call) => (call.url === '/api/sessions/s-1' ? (() => {
      const next = replies.shift();
      return next ? { body: next } : { status: 500, body: { error: { code: 'internal_error', message: 'Hiccup.' } } };
    })() : undefined));
    const reads = () => calls.filter((c) => c.url === '/api/sessions/s-1').length;
    open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));

    expect(await screen.findByText('The interviewer is replying…')).toBeInTheDocument();
    // Step the clock until each poll has happened (the next poll is scheduled after the last one settles).
    const pollUntil = async (n: number) => {
      for (let step = 0; step < 50 && reads() < n; step += 1) await act(() => vi.advanceTimersByTimeAsync(100));
      expect(reads()).toBeGreaterThanOrEqual(n);
    };
    await pollUntil(2);
    await pollUntil(3);
    expect(await screen.findByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
  });

  it('sends scratchpad saves one at a time, in order', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let first = true;
    const { calls } = api({
      get: asking,
      other: (call) => {
        if (!call.url.endsWith('/scratchpad')) return undefined;
        const reply = { body: { savedAt: '2026-12-21T10:00:00.000Z' }, gate: first ? gate : undefined };
        first = false;
        return reply;
      },
    });
    const { user } = open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    const pad = await screen.findByRole('textbox', { name: 'Scratchpad' });
    const saves = () => calls.filter((c) => c.url.endsWith('/scratchpad')).map((c) => c.body);

    await user.type(pad, 'a');
    await act(async () => void vi.advanceTimersByTime(800));
    await user.type(pad, 'b');
    await act(async () => void vi.advanceTimersByTime(800));
    expect(saves()).toEqual([{ text: 'a' }]);
    release();
    await waitFor(() => expect(saves()).toEqual([{ text: 'a' }, { text: 'ab' }]));
  });

  it('explains an interrupted session', async () => {
    api({ get: sessionView({ ...asking, status: 'interrupted', phase: 'done' }) });
    open();

    expect(await screen.findByText(/This session was interrupted when the app stopped/)).toBeInTheDocument();
  });
});

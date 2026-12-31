import type { SessionView } from '@interview-prep/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecorderContext } from '../voice/index.ts';
import { fakeRecorder, recordingView } from '../voice/testing.tsx';
import { sessionView } from './fixtures.ts';
import { LiveSessionScreen } from './LiveSessionScreen.tsx';
import { AudioOutputContext } from '../speech/index.ts';
import { ttsView } from '../speech/fixtures.ts';
import { fakeOutput } from '../speech/testing.tsx';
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

describe('small talk on the live screen (028)', () => {
  const chat = { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi! How has your week been?' } as const;
  const warming = sessionView({ phase: 'answer', questionNumber: 0, setup: { ...sessionView().setup, smallTalk: true }, transcript: [chat] });

  it('shows Small talk in the header and a Small talk card instead of the answer shape', async () => {
    api({ get: warming });
    open();

    expect(await screen.findByText('Small talk', { selector: '.tag' })).toBeInTheDocument();
    expect(screen.queryByText(/Question 0/)).toBeNull();
    expect(screen.getByRole('region', { name: 'Small talk' })).toHaveTextContent('Warm-up chat before the first question');
    expect(screen.queryByRole('region', { name: 'Answer shape' })).toBeNull();
    expect(screen.getByText('Hi! How has your week been?')).toBeInTheDocument();
  });

  it('brings back the answer shape and the question count with question 1', async () => {
    const asked = { ...warming, questionNumber: 1, transcript: [chat, { speaker: 'you', kind: 'answer', question: 0, text: 'Good, thanks.' } as const, q1] };
    api({ get: warming, turn: () => turnReply('Hello. Tell me about a conflict.', asked) });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Good, thanks.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    expect(await screen.findByText('Question 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Answer shape' })).toHaveTextContent('No answer yet for this question');
    expect(screen.queryByRole('region', { name: 'Small talk' })).toBeNull();
  });
});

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
    expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'I listened.', startMs: expect.any(Number) });
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('');
  });

  it('sends the time to start: from the delivered question to the first typed character (026, D-444)', async () => {
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { calls } = api({ get: asking, turn: () => turnReply('Next?', asking) });
    const { user } = open();
    const box = await screen.findByRole('textbox', { name: 'Your answer' });
    now = 5_200;
    await user.type(box, 'I');
    now = 9_000;
    await user.type(box, ' listened.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'I listened.', startMs: 4_200 }));
  });

  it('does not count paused time', async () => {
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { calls } = api({ get: asking, turn: () => turnReply('Next?', asking), other: (call) => {
      if (call.url.endsWith('/pause')) return { body: { ...asking, paused: true } };
      if (call.url.endsWith('/resume')) return { body: asking };
      return undefined;
    } });
    const { user } = open();
    await screen.findByRole('textbox', { name: 'Your answer' });
    now = 3_000;
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    await screen.findByRole('button', { name: 'Resume' });
    now = 60_000;
    await user.click(screen.getByRole('button', { name: 'Resume' }));
    await screen.findByRole('button', { name: 'Pause' });
    now = 61_000;
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'Go.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'Go.', startMs: 3_000 }));
  });

  it('sends with Ctrl+Enter', async () => {
    const { calls } = api({ get: asking, turn: () => turnReply('Next?', asking) });
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Typed{Control>}{Enter}{/Control}');
    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'Typed', startMs: expect.any(Number) }));
  });

  it('shows Interview complete and the session link after the closing', async () => {
    const done = sessionView({ status: 'completed', phase: 'done', questionNumber: 1, transcript: [q1] });
    api({ get: done });
    open();

    expect(await screen.findByText('Interview complete.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See your feedback' })).toHaveAttribute('href', '/feedback/s-1');
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).toBeNull();
  });

  it('restores a reloaded session without starting a turn', async () => {
    const { calls } = api({ get: sessionView({ ...asking, scratchpad: 'old notes', remainingMs: 600_000 }) });
    open();

    expect(await screen.findByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Scratchpad' })).toHaveValue('old notes');
    expect(screen.getByText('10:00 left')).toBeInTheDocument();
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
    expect(screen.getByText('Words for this question: 9')).toBeInTheDocument();
  });

  it('shows only the word count for open-ended sessions', async () => {
    api({ get: sessionView({ ...asking, setup: { ...asking.setup, type: 'open-ended' } }) });
    open();

    expect(await screen.findByText('No answer yet for this question')).toBeInTheDocument();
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
    expect(calls.filter((c) => c.url.endsWith('/turns')).map((c) => c.body)).toEqual([{ answer: 'Mine.', startMs: expect.any(Number) }, {}]);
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
    expect(calls.filter((c) => c.url.endsWith('/turns')).map((c) => c.body)).toEqual([{ answer: 'Mine.', startMs: expect.any(Number) }, {}]);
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

describe('Live session screen — voice answers (016)', () => {
  const ready = { testMode: true, status: { state: 'ready', message: 'Ready (test mode)', model: 'fake', device: null, available: true }, settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, models: [], personalFile: '/x/stt.yaml', configErrors: [], fillers: ['um', 'you know'] };
  const voiceSession = sessionView({ ...asking, setup: { ...asking.setup, answerBy: 'push-to-talk' } });

  function voiceApi(stt: unknown, session = voiceSession, turn?: (call: Call) => Reply) {
    return api({ get: session, turn: turn ?? (() => turnReply('Next?', session)), other: (call) => {
      if (call.url === '/api/settings/stt') return stt === undefined ? { status: 503, body: { error: { code: 'stt_failed', message: 'Speech to text is not configured in this app.' } } } : { body: stt };
      if (call.url.endsWith('/recordings')) return { body: recordingView() };
      return undefined;
    } });
  }

  const renderWithMic = (mic = fakeRecorder()) => {
    const user = userEvent.setup();
    renderAt('/live/s-1', '/live/:id', <RecorderContext.Provider value={mic.recorder}><LiveSessionScreen /></RecorderContext.Provider>, user);
    return { user, mic };
  };

  it('starts in the mode chosen at setup and shows only the voice panel, no typed box (026, D-420)', async () => {
    voiceApi(ready);
    renderWithMic();
    expect(await screen.findByRole('region', { name: 'Voice answer' })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Answer by' })).getByRole('radio', { name: 'Push to talk' })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).toBeNull();
  });

  it('keeps a typed draft while a voice mode is chosen and shows it again for Typing', async () => {
    voiceApi(ready);
    const { user } = renderWithMic();
    await user.click(await screen.findByRole('radio', { name: 'Typing' }));
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A draft');
    await user.click(screen.getByRole('radio', { name: 'Push to talk' }));
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Typing' }));
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('A draft');
  });

  it('records, reviews, edits and sends the transcript with its recording; delivery shows in the answer shape', async () => {
    const { calls } = voiceApi(ready);
    const { user } = renderWithMic();
    await user.click(await screen.findByRole('button', { name: 'Start answering' }));
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    const box = await screen.findByRole('textbox', { name: 'Transcript' });
    expect(within(screen.getByRole('list', { name: 'Delivery' })).getByText('Fillers 2 (um ×1, you know ×1)')).toBeInTheDocument();
    await user.clear(box);
    await user.type(box, 'The launch slipped.');
    await user.click(within(screen.getByRole('region', { name: 'Review before sending' })).getByRole('button', { name: 'Send answer' }));
    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'The launch slipped.', recording: 'rec-1', startMs: expect.any(Number) }));
  });

  it('sends the time to start up to the mic press (026, D-444)', async () => {
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { calls } = voiceApi(ready);
    const { user } = renderWithMic();
    const press = await screen.findByRole('button', { name: 'Start answering' });
    now = 7_500;
    await user.click(press);
    now = 20_000;
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await user.click(within(await screen.findByRole('region', { name: 'Review before sending' })).getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'Um, the launch slipped, you know.', recording: 'rec-1', startMs: 6_500 }));
  });

  it('keeps the typed box and its draft when typing started before speech to text reported ready', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    api({ get: voiceSession, other: (call) => (call.url === '/api/settings/stt' ? { body: ready, gate } : undefined) });
    const { user } = renderWithMic();
    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Early words');
    release();
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Push to talk' })).toBeEnabled());
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('Early words');
    expect(screen.getByRole('radio', { name: 'Typing' })).toBeChecked();
  });

  it('keeps the typed box when Typing was picked while speech to text was still being checked (038)', async () => {
    // During the check Typing shows as chosen (the fallback); picking it again is still a choice.
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    api({ get: voiceSession, other: (call) => (call.url === '/api/settings/stt' ? { body: ready, gate } : undefined) });
    const { user } = renderWithMic();
    const typing = await screen.findByRole('radio', { name: 'Typing' });
    expect(typing).toBeChecked();

    await user.click(typing);
    release();

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Push to talk' })).toBeEnabled());
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Typing' })).toBeChecked();
    expect(screen.queryByRole('region', { name: 'Voice answer' })).toBeNull();
  });

  it('switches to typing, which hides the voice panel and shows the typed box', async () => {
    voiceApi(ready);
    const { user } = renderWithMic();
    await user.click(await screen.findByRole('radio', { name: 'Typing' }));
    expect(screen.queryByRole('region', { name: 'Voice answer' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeEnabled();
  });

  it('falls back to typing and says why when speech to text is unavailable', async () => {
    voiceApi({ ...ready, status: { state: 'not_installed', message: 'The speech program is not installed.', model: 'small', device: null, available: false, command: 'uv sync' } });
    renderWithMic();
    expect(await screen.findByText(/Speech to text isn't available: The speech program is not installed\./)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Push to talk/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Typing' })).toBeChecked();
    expect(screen.queryByRole('region', { name: 'Voice answer' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings#speech-title');
  });

  it('shows the session delivery summary from saved voice answers', async () => {
    const delivery = [{ answer: 1, seconds: 60, words: 140, wpm: 140, fillers: { total: 2, counts: { um: 2 } }, pauses: { count: 0, longest: 0 } }];
    const transcript = [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'I listened.' } as const, { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why?' } as const];
    voiceApi(ready, { ...voiceSession, transcript, delivery, timeToStart: [{ answer: 1, seconds: 3.5 }] });
    renderWithMic();
    expect(await screen.findByText('This session: 1 voice answer · 140 words/min · 2 fillers/min')).toBeInTheDocument();
    expect(screen.getByText('Pace 140 words/min')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Last voice answer · Question 1' })).toBeInTheDocument();
    expect(screen.getByText('Time to start, last answer: 3.5 s')).toBeInTheDocument();
    expect(screen.getByText('Words for this question: 2')).toBeInTheDocument();
  });
});

describe('Live session screen — interviewer voice (017)', () => {
  const voiceOn = sessionView({ ...asking, setup: { ...asking.setup, interviewerVoice: true } });
  const sttReady = { testMode: true, status: { state: 'ready', message: 'Ready', model: 'fake', device: null, available: true }, settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, models: [], personalFile: '/x/stt.yaml', configErrors: [], fillers: [] };

  function voiceApi(options: { session?: SessionView; tts?: unknown; speak?: () => Reply; turn?: (call: Call) => Reply } = {}) {
    const spoken: string[] = [];
    const session = options.session ?? voiceOn;
    const result = api({ get: session, turn: options.turn ?? (() => turnReply('Next?', session)), other: (call) => {
      if (call.url === '/api/settings/tts') return { body: options.tts ?? ttsView() };
      if (call.url === '/api/settings/stt') return { body: sttReady };
      if (call.url === '/api/tts/speak') {
        spoken.push((call.body as { text: string }).text);
        return options.speak?.() ?? { body: {} };
      }
      if (call.url.endsWith('/recordings')) return { body: recordingView() };
      if (call.url.endsWith('/pause')) return { body: { ...session, paused: true } };
      return undefined;
    } });
    return { ...result, spoken };
  }

  const render = (output = fakeOutput(), mic = fakeRecorder()) => {
    const user = userEvent.setup();
    renderAt('/live/s-1', '/live/:id', (
      <AudioOutputContext.Provider value={output.output}>
        <RecorderContext.Provider value={mic.recorder}><LiveSessionScreen /></RecorderContext.Provider>
      </AudioOutputContext.Provider>
    ), user);
    return { user, output, mic };
  };
  const region = () => screen.getByRole('region', { name: 'Interviewer voice' });

  it('shows the voice controls, replays the last turn and stops', async () => {
    const { spoken } = voiceApi();
    const { user, output } = render();
    const toggle = await screen.findByRole('checkbox', { name: "Speak the interviewer's turns" });
    await waitFor(() => expect(toggle).toBeChecked());
    await user.click(within(region()).getByRole('button', { name: 'Replay' }));
    await waitFor(() => expect(spoken).toEqual(['Hello.', 'Tell me about a conflict.']));
    await waitFor(() => expect(output.log.plays).toBe(1));
    expect(within(region()).getByRole('status')).toHaveTextContent('Speaking…');
    await user.click(within(region()).getByRole('button', { name: 'Stop speaking' }));
    expect(output.log.stops).toBe(1);
  });

  it('speaks the streamed reply after an answer, and not when switched off', async () => {
    const next = sessionView({ ...voiceOn, transcript: [q1, { speaker: 'you', kind: 'answer', question: 1, text: 'I listened.' }, { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'Why did that work?' }] });
    const { spoken } = voiceApi({ turn: () => turnReply('Why did that work?', next) });
    const { user } = render();
    await user.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'I listened.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    await waitFor(() => expect(spoken).toEqual(['Why did that work?']));
  });

  it('hides and shows the interviewer text', async () => {
    voiceApi();
    const { user } = render();
    const hide = await screen.findByRole('button', { name: 'Hide interviewer text' });
    expect(hide).toHaveAttribute('aria-pressed', 'false');
    await user.click(hide);
    expect(screen.getByRole('button', { name: 'Show interviewer text' })).toHaveAttribute('aria-pressed', 'true');
    const log = screen.getByRole('log', { name: 'Conversation' });
    expect(within(log).queryByText('Hello. Tell me about a conflict.')).toBeNull();
    expect(within(log).getByText('Text hidden')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show interviewer text' }));
    expect(within(log).getByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
  });

  it('shows the text again and offers Try again when speaking fails', async () => {
    voiceApi({ speak: () => ({ status: 503, body: { error: { code: 'tts_failed', message: 'No English voice is installed.' } } }) });
    const { user } = render();
    await user.click(await screen.findByRole('button', { name: 'Hide interviewer text' }));
    await user.click(within(region()).getByRole('button', { name: 'Replay' }));
    expect(await within(region()).findByText("Couldn't speak: No English voice is installed.")).toBeInTheDocument();
    expect(within(region()).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(within(screen.getByRole('log', { name: 'Conversation' })).getByText('Hello. Tell me about a conflict.')).toBeInTheDocument();
  });

  it('is off and disabled with the reason when voices are unavailable', async () => {
    voiceApi({ tts: ttsView({ state: 'not_installed', message: "Voices aren't set up yet.", available: false }) });
    render();
    expect(await within(await screen.findByRole('region', { name: 'Interviewer voice' })).findByText(/Voices aren't available/)).toBeInTheDocument();
    const toggle = screen.getByRole('checkbox', { name: "Speak the interviewer's turns" });
    expect(toggle).toBeDisabled();
    expect(toggle).not.toBeChecked();
  });

  it('pressing the mic stops playback first, and Replay is disabled while recording', async () => {
    voiceApi({ session: sessionView({ ...voiceOn, setup: { ...voiceOn.setup, answerBy: 'push-to-talk' } }) });
    const { user, output, mic } = render();
    await user.click(await screen.findByRole('button', { name: 'Replay' }));
    await waitFor(() => expect(output.playing()).toBe(true));
    await user.click(await screen.findByRole('button', { name: 'Start answering' }));
    await waitFor(() => expect(mic.log.starts).toBe(1));
    expect(output.playing()).toBe(false);
    expect(within(region()).getByRole('button', { name: 'Replay' })).toBeDisabled();
  });

  it('does not count the time the interviewer voice is speaking (026, D-444)', async () => {
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { calls } = voiceApi();
    const { user, output } = render();
    const replay = await screen.findByRole('button', { name: 'Replay' });
    await waitFor(() => expect(replay).toBeEnabled());
    now = 2_000;
    await user.click(replay);
    await waitFor(() => expect(output.playing()).toBe(true));
    now = 6_000;
    await user.click(within(region()).getByRole('button', { name: 'Stop speaking' }));
    await waitFor(() => expect(output.playing()).toBe(false));
    now = 7_000;
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'Hi.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'Hi.', startMs: 2_000 }));
  });

  it('stops playback on Pause', async () => {
    voiceApi();
    const { user, output } = render();
    await user.click(await screen.findByRole('button', { name: 'Replay' }));
    await waitFor(() => expect(output.playing()).toBe(true));
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(output.playing()).toBe(false));
  });
});

describe('coach hints and answer notes on the live screen (029)', () => {
  const hint = { question: 1, atMs: 5_000, text: 'Use your launch story.', story: null, auto: false };

  it('keeps the time to start running when a hint is asked for, and keeps the hint out of the conversation', async () => {
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { calls } = api({
      get: asking,
      turn: () => turnReply('Next?', asking),
      other: (call) => (call.url.endsWith('/coach-hints') ? { body: { hint, session: { ...asking, coachHints: [hint] } } } : undefined),
    });
    const { user } = open();
    const box = await screen.findByRole('textbox', { name: 'Your answer' });
    now = 3_000;
    await user.click(screen.getByRole('button', { name: 'Ask the coach for a hint' }));
    expect(await within(screen.getByRole('region', { name: 'Coach' })).findByText('Use your launch story.')).toBeInTheDocument();
    now = 6_000;
    await user.type(box, 'I listened.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/turns'))?.body).toEqual({ answer: 'I listened.', startMs: 5_000 }));
    expect(within(screen.getByRole('log', { name: 'Conversation' })).queryByText('Use your launch story.')).toBeNull();
  });

  it('shows Answer notes with notes after each answer', async () => {
    api({ get: { ...asking, setup: { ...asking.setup, feedback: 'after-each' } } });
    open();
    expect(await screen.findByRole('region', { name: 'Answer notes' })).toBeInTheDocument();
  });

  it('shows the Coach panel without Answer notes at other timings', async () => {
    api({ get: asking });
    open();
    expect(await screen.findByRole('region', { name: 'Coach' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Answer notes' })).toBeNull();
  });
});

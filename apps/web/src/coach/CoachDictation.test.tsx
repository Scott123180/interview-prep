import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioOutputContext } from '../speech/index.ts';
import { ttsView } from '../speech/fixtures.ts';
import { fakeOutput } from '../speech/testing.tsx';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { MicError, RecorderContext } from '../voice/index.ts';
import { fakeRecorder, recordingView } from '../voice/testing.tsx';
import { CoachScreen } from './CoachScreen.tsx';
import { coachHome, conversation, summary } from './fixtures.ts';

// Dictating to the coach (027): fake microphone, fake speech to text replies, fake audio output.

const HEARD = 'How should I split my week?';
const ready = { testMode: true, status: { state: 'ready', message: 'Ready (test mode)', model: 'fake', device: null, available: true }, settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, models: [], personalFile: '/x/stt.yaml', configErrors: [], fillers: ['um', 'you know'] };
const unavailable = { ...ready, status: { ...ready.status, state: 'download_needed', message: 'The speech model is not downloaded.', available: false } };

interface Options {
  stt?: unknown;
  sttGate?: Promise<void>;
  other?: (call: Call) => Reply | undefined;
  mic?: ReturnType<typeof fakeRecorder>;
  output?: ReturnType<typeof fakeOutput>;
  path?: string;
}

function setup({ stt = ready, sttGate, other = () => undefined, mic = fakeRecorder(), output = fakeOutput(), path = '/coach' }: Options = {}) {
  const calls = stubFetch((call) => {
    if (call.url === '/api/coach') return { body: coachHome() };
    if (call.url === '/api/coach/context') return { body: summary() };
    if (call.url === '/api/settings/stt') return { body: stt, gate: sttGate };
    if (call.url === '/api/stt/transcribe') return { body: recordingView(HEARD).transcript };
    return other(call);
  });
  const { user } = renderRoute(path, '/coach/:id?', (
    <AudioOutputContext.Provider value={output.output}>
      <RecorderContext.Provider value={mic.recorder}><CoachScreen /></RecorderContext.Provider>
    </AudioOutputContext.Provider>
  ));
  return { calls, user, mic, output };
}

const messageBy = () => screen.getByRole('group', { name: 'Message by' });
const voice = () => screen.getByRole('region', { name: 'Talk to the coach' });
const status = () => voice().querySelector('#voice-status')!.textContent;

async function recordOnce(user: ReturnType<typeof setup>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Talk to the coach' }));
  await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
  return screen.findByRole('textbox', { name: 'Transcript' });
}

afterEach(() => vi.useRealTimers());

describe('Coach dictation — push to talk (027)', () => {
  it('opens on Push to talk with only the mic, and says audio stays on this computer', async () => {
    setup();
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeChecked());
    expect(screen.getByRole('button', { name: 'Talk to the coach' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Message the coach' })).toBeNull();
    expect(screen.getByText('Your voice is transcribed on this computer; only the text you send goes to the coach.')).toBeInTheDocument();
    expect(status()).toBe('Hold the mic or Space to talk. A short press starts, the next press stops.');
  });

  it('transcribes locally, lets you edit, and sends the edited text as your message', async () => {
    const view = conversation();
    const { calls, user } = setup({ other: (call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'conversation', conversation: { ...view, messages: view.messages.slice(0, 1), busy: true } }, { type: 'done', conversation: view }] } : undefined) });
    const box = await recordOnce(user);
    expect(box).toHaveValue(HEARD);
    expect(status()).toBe('Check your message');
    const upload = calls.find((c) => c.url === '/api/stt/transcribe')!;
    expect(upload.method).toBe('POST');
    expect(calls.some((c) => c.url.includes('/recordings'))).toBe(false);
    expect(screen.queryByRole('list', { name: 'Delivery' })).toBeNull();
    expect(screen.queryByText(/Time to start/)).toBeNull();
    await user.clear(box);
    await user.type(box, 'How should I plan?');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/coach/conversations')?.body).toMatchObject({ mode: 'ask', subject: null, message: 'How should I plan?' }));
    expect(await within(screen.getByRole('log', { name: 'Conversation' })).findByText('Stories first.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Review before sending' })).toBeNull());
  });

  it('disables the mic while the coach replies and offers Stop', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const view = conversation();
    const { calls, user } = setup({ path: `/coach/${view.id}`, other: (call) => {
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}`) return { body: view };
      if (call.url.endsWith('/messages')) return { lines: [{ type: 'conversation', conversation: { ...view, busy: true } }, { type: 'done', conversation: view }], gate };
      if (call.url.endsWith('/stop')) return (release(), { body: { stopped: true } });
      return undefined;
    } });
    await screen.findByText('Stories first.');
    await recordOnce(user);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(status()).toBe('The coach is replying…'));
    expect(screen.getByRole('button', { name: 'Talk to the coach' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Stop the reply' }));
    expect(calls.some((c) => c.url.endsWith('/stop'))).toBe(true);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Talk to the coach' })).toBeEnabled());
  });

  it('points to Typing under Message by when the microphone is refused', async () => {
    const { user } = setup({ mic: fakeRecorder({ refuse: new MicError('blocked', "Microphone blocked. Allow it in the browser's site settings.") }) });
    await user.click(await screen.findByRole('button', { name: 'Talk to the coach' }));
    await waitFor(() => expect(status()).toBe("Microphone blocked. Allow it in the browser's site settings. Or choose Typing under Message by."));
  });
});

describe('Coach dictation — typing and switching (027)', () => {
  it('keeps a typed draft across a switch to Push to talk and back', async () => {
    const { user } = setup();
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeChecked());
    await user.click(within(messageBy()).getByRole('radio', { name: 'Typing' }));
    await user.type(screen.getByRole('textbox', { name: 'Message the coach' }), 'Half a thought');
    await user.click(within(messageBy()).getByRole('radio', { name: /^Push to talk/ }));
    expect(screen.queryByRole('textbox', { name: 'Message the coach' })).toBeNull();
    await user.click(within(messageBy()).getByRole('radio', { name: 'Typing' }));
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toHaveValue('Half a thought');
  });

  it('moves a transcript in review into the typed box on Typing, sending nothing', async () => {
    const { calls, user } = setup();
    await recordOnce(user);
    await user.click(within(messageBy()).getByRole('radio', { name: 'Typing' }));
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toHaveValue(HEARD);
    expect(calls.some((c) => c.url.startsWith('/api/coach/conversations'))).toBe(false);
  });

  it('opens on Typing when a suggested first message is prefilled', async () => {
    setup({ path: '/coach?mode=check-in&from=catch-up' });
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeEnabled());
    expect(within(messageBy()).getByRole('radio', { name: 'Typing' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toHaveValue("I'm behind on my plan. Can we talk through the catch-up options?");
  });

  it('stays on Typing when you type while speech to text is being checked', async () => {
    let release!: () => void;
    const sttGate = new Promise<void>((r) => (release = r));
    const { user } = setup({ sttGate });
    const box = await screen.findByRole('textbox', { name: 'Message the coach' });
    await user.type(box, 'Typed early');
    await act(async () => release());
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeEnabled());
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toHaveValue('Typed early');
  });
});

describe('Coach dictation — suggested first messages (027 review)', () => {
  it('shows the suggestion again for a second new conversation in the same mode', async () => {
    const view = conversation({ mode: 'check-in' });
    const { user } = setup({ path: '/coach?mode=check-in', other: (call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'conversation', conversation: view }, { type: 'done', conversation: view }] } : undefined) });
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(`/coach/${view.id}`));
    await user.click(screen.getByRole('radio', { name: 'Weekly check-in' }));
    expect(await screen.findByRole('textbox', { name: 'Message the coach' })).toHaveValue("Let's review my week.");
  });

  it('opens a conversation with a suggestion on Typing even after a voice choice', async () => {
    const { user } = setup();
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: /^Push to talk/ })).toBeChecked());
    await user.click(within(messageBy()).getByRole('radio', { name: 'Hands-free' }));
    await user.click(screen.getByRole('radio', { name: 'Weekly check-in' }));
    expect(await screen.findByRole('textbox', { name: 'Message the coach' })).toHaveValue("Let's review my week.");
    expect(within(messageBy()).getByRole('radio', { name: 'Typing' })).toBeChecked();
  });
});

describe('Coach dictation — hands-free (027)', () => {
  it('listens by itself, then sends after the countdown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const view = conversation();
    const { calls, user, mic } = setup({ other: (call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'conversation', conversation: view }, { type: 'done', conversation: view }] } : undefined) });
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: 'Hands-free' })).toBeEnabled());
    await user.click(within(messageBy()).getByRole('radio', { name: 'Hands-free' }));
    await waitFor(() => expect(mic.log.starts).toBe(1));
    await user.click(screen.getByRole('button', { name: 'Stop recording' }));
    expect(await screen.findByText(/^Sending in 5/)).toBeInTheDocument();
    for (let i = 0; i <= 5; i += 1) await act(async () => void vi.advanceTimersByTime(1000));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/coach/conversations')?.body).toMatchObject({ message: HEARD }));
  });

  it('does not listen while a reply streams', async () => {
    const gate = new Promise<void>(() => undefined);
    const view = conversation({ busy: false });
    const { user, mic } = setup({ path: '/coach?mode=check-in&from=catch-up', other: (call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'conversation', conversation: { ...view, busy: true } }], gate } : undefined) });
    await waitFor(() => expect(within(messageBy()).getByRole('radio', { name: 'Hands-free' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await user.click(within(messageBy()).getByRole('radio', { name: 'Hands-free' }));
    await waitFor(() => expect(status()).toBe('The coach is replying…'));
    expect(mic.log.starts).toBe(0);
  });

  it('waits while a reply is read aloud, and the mic stops the reading first (FR-008)', async () => {
    const view = conversation();
    const output = fakeOutput();
    const { user, mic } = setup({ path: `/coach/${view.id}`, output, other: (call) => {
      if (call.url === '/api/settings/tts') return { body: ttsView() };
      if (call.url === '/api/tts/speak') return { body: {} };
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}`) return { body: view };
      return undefined;
    } });
    await user.click(await screen.findByRole('button', { name: 'Read this reply aloud' }));
    await waitFor(() => expect(output.playing()).toBe(true));
    await user.click(within(messageBy()).getByRole('radio', { name: 'Hands-free' }));
    await waitFor(() => expect(status()).toBe('Reading the reply aloud…'));
    expect(mic.log.starts).toBe(0);
    await user.click(screen.getByRole('button', { name: 'Talk to the coach' }));
    expect(output.playing()).toBe(false);
    await waitFor(() => expect(mic.log.starts).toBe(1));
  });
});

describe('Coach dictation — read aloud (027 review)', () => {
  it('disables Read aloud while a message is being recorded, so a reply is never recorded', async () => {
    const view = conversation();
    const { user } = setup({ path: `/coach/${view.id}`, other: (call) => {
      if (call.url === '/api/settings/tts') return { body: ttsView() };
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}`) return { body: view };
      return undefined;
    } });
    const read = await screen.findByRole('button', { name: 'Read this reply aloud' });
    await user.click(await screen.findByRole('button', { name: 'Talk to the coach' }));
    await screen.findByRole('button', { name: 'Stop recording' });
    expect(read).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Stop recording' }));
    await screen.findByRole('textbox', { name: 'Transcript' });
    expect(screen.getByRole('button', { name: 'Read this reply aloud' })).toBeEnabled();
  });
});

describe('Coach dictation — speech to text not available (027)', () => {
  it('shows Checking… on the voice choices and the typed box while checking', async () => {
    setup({ sttGate: new Promise<void>(() => undefined) });
    const group = await screen.findByRole('group', { name: 'Message by' });
    expect(within(group).getByRole('radio', { name: /^Push to talk/ })).toBeDisabled();
    expect(within(group).getAllByText('Checking…')).toHaveLength(2);
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toBeInTheDocument();
  });

  it('shows Unavailable with the reason and a Settings link, and the typed box', async () => {
    setup({ stt: unavailable });
    await waitFor(() => expect(within(messageBy()).getAllByText('Unavailable')).toHaveLength(2));
    expect(screen.getByText(/The speech model is not downloaded\./)).toBeInTheDocument();
    expect(within(messageBy()).getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings#speech-title');
    expect(screen.getByRole('textbox', { name: 'Message the coach' })).toBeInTheDocument();
  });
});

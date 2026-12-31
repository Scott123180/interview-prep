import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { sessionTranscriber } from './api.ts';
import { RecorderContext } from './recorder.ts';
import { fakeRecorder, recordingView } from './testing.tsx';
import { VoicePanel, type VoicePanelProps } from './VoicePanel.tsx';
import { COUNTDOWN_SEC } from './voiceState.ts';

afterEach(() => vi.useRealTimers());

function setup(props: Partial<VoicePanelProps> = {}, mic = fakeRecorder(), reply: () => { status?: number; body: unknown } = () => ({ body: recordingView() })) {
  const calls = stubFetch((call) => (call.url.endsWith('/recordings') ? reply() : undefined));
  const onSend = vi.fn(async () => true);
  const onReview = vi.fn();
  const all: VoicePanelProps = { transcribe: sessionTranscriber('s-1'), mode: 'push-to-talk', turnKey: 1, blocked: undefined, unavailable: undefined, fillers: ['um', 'you know'], onSend, onReview, onRestart: vi.fn(), ...props };
  const ui = (p: VoicePanelProps): ReactNode => (
    <MemoryRouter>
      <RecorderContext.Provider value={mic.recorder}>
        <VoicePanel {...p} />
      </RecorderContext.Provider>
    </MemoryRouter>
  );
  const view = render(ui(all));
  return { calls, onSend, onReview, mic, rerender: (p: Partial<VoicePanelProps>) => view.rerender(ui({ ...all, ...p })), user: userEvent.setup({ advanceTimers: (ms) => void (vi.isFakeTimers() && vi.advanceTimersByTime(ms)) }) };
}

const mic = () => screen.getByRole('button', { name: 'Start answering' });
const status = () => screen.getByRole('region', { name: 'Voice answer' }).querySelector('#voice-status')!.textContent;

describe('push to talk', () => {
  it('starts on a click (tap), stops on the next click, transcribes, and opens the review', async () => {
    const { calls, onReview, user } = setup();
    expect(status()).toBe('Hold the mic or Space to answer. A short press starts, the next press stops.');
    await user.click(mic());
    const stop = await screen.findByRole('button', { name: 'Stop recording' });
    expect(stop).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toBe('Recording — press again to stop');
    expect(screen.getByRole('meter', { name: 'Microphone level' })).toBeInTheDocument();
    expect(screen.getByLabelText('Recording time')).toHaveTextContent('0:00');
    await user.click(stop);
    const review = await screen.findByRole('region', { name: 'Review before sending' });
    expect(review).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Transcript' })).toHaveValue('Um, the launch slipped, you know.');
    expect(status()).toBe('Check your answer');
    const upload = calls.find((c) => c.url === '/api/sessions/s-1/recordings')!;
    expect(upload.method).toBe('POST');
    expect(upload.body).toBeInstanceOf(Blob);
    expect(onReview).toHaveBeenLastCalledWith({ text: 'Um, the launch slipped, you know.', delivery: expect.objectContaining({ words: 6, fillers: { total: 2, counts: { um: 1, 'you know': 1 } } }) });
    await user.clear(screen.getByRole('textbox', { name: 'Transcript' }));
    await user.type(screen.getByRole('textbox', { name: 'Transcript' }), 'The launch slipped.');
    expect(onReview).toHaveBeenLastCalledWith({ text: 'The launch slipped.', delivery: expect.objectContaining({ words: 3, fillers: { total: 0, counts: {} } }) });
  });

  it('ignores Space typed in a text field', async () => {
    const { mic: fake, user } = setup();
    const outside = document.createElement('textarea');
    document.body.append(outside);
    await user.click(outside);
    await user.keyboard(' ');
    expect(fake.log.starts).toBe(0);
    outside.remove();
  });

  it('leaves Space on the drawing canvas to the canvas, where Ctrl+Shift+M still starts (037)', async () => {
    const { mic: fake, user } = setup();
    const canvas = document.createElement('div');
    canvas.className = 'excalidraw';
    canvas.tabIndex = 0;
    document.body.append(canvas);
    canvas.focus();
    await user.keyboard('[Space>]');
    await user.keyboard('[/Space]');
    expect(fake.log.starts).toBe(0);
    await user.keyboard('{Control>}{Shift>}M{/Shift}{/Control}');
    expect(fake.log.starts).toBe(1);
    canvas.remove();
  });

  it('starts and stops with Ctrl+Shift+M, also from inside a text field such as the editor (036)', async () => {
    const { mic: fake, user } = setup();
    const editor = document.createElement('textarea');
    document.body.append(editor);
    await user.click(editor);
    await user.keyboard('{Control>}{Shift>}M{/Shift}{/Control}');
    expect(fake.log.starts).toBe(1);
    expect(status()).toBe('Recording — press again to stop');
    await user.keyboard('{Control>}{Shift>}M{/Shift}{/Control}');
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toBeInTheDocument();
    editor.remove();
  });

  it('keeps recording when Ctrl+Shift+M is held a while before release (a tap, not a hold)', async () => {
    const { mic: fake, user } = setup();
    await user.keyboard('{Control>}{Shift>}[KeyM>]');
    await act(async () => void (await new Promise((r) => setTimeout(r, 450))));
    await user.keyboard('[/KeyM]{/Shift}{/Control}');
    expect(fake.log.starts).toBe(1);
    expect(status()).toBe('Recording — press again to stop');
  });

  it('records while the mic is held and stops on release', async () => {
    const { user } = setup();
    await user.pointer({ keys: '[MouseLeft>]', target: mic() });
    expect(status()).toBe('Recording — release to stop');
    await act(async () => void (await new Promise((r) => setTimeout(r, 450))));
    await user.pointer({ keys: '[/MouseLeft]', target: screen.getByRole('button', { name: 'Stop recording' }) });
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toBeInTheDocument();
  });

  it('works with Space held outside text fields, and with Enter on the focused mic', async () => {
    const { user } = setup();
    await user.keyboard('[Space>]');
    expect(status()).toBe('Recording — release to stop');
    await act(async () => void (await new Promise((r) => setTimeout(r, 450))));
    await user.keyboard('[/Space]');
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    mic().focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Stop recording' })).toBeInTheDocument();
  });

  it('sends the edited transcript with the recording id, then returns to idle', async () => {
    const { onSend, user } = setup();
    await user.click(mic());
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    const box = await screen.findByRole('textbox', { name: 'Transcript' });
    await user.clear(box);
    expect(screen.getByRole('button', { name: 'Send answer' })).toBeDisabled();
    await user.type(box, 'The launch slipped.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(onSend).toHaveBeenCalledWith('The launch slipped.', 'rec-1');
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Review before sending' })).toBeNull());
  });

  it('discards and re-records', async () => {
    const { mic: fake, user } = setup();
    await user.click(mic());
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await user.click(await screen.findByRole('button', { name: 'Re-record' }));
    expect(screen.getByRole('button', { name: 'Stop recording' })).toBeInTheDocument();
    expect(fake.log.starts).toBe(2);
    await user.click(screen.getByRole('button', { name: 'Stop recording' }));
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('region', { name: 'Review before sending' })).toBeNull();
  });

  it('says nothing was heard for a recording that is too short or has no words', async () => {
    setup({}, fakeRecorder({ durationMs: 100 }));
    await userEvent.click(mic());
    await userEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await waitFor(() => expect(status()).toBe('Nothing was heard. Try again.'));
  });

  it('says the microphone is blocked and points to the Typing choice (026, D-420)', async () => {
    const { MicError } = await import('./recorder.ts');
    setup({}, fakeRecorder({ refuse: new MicError('blocked', "Microphone blocked. Allow it in the browser's site settings.") }));
    await userEvent.click(mic());
    await waitFor(() => expect(status()).toBe("Microphone blocked. Allow it in the browser's site settings. Or choose Typing under Answer by."));
  });

  it('points to the Typing choice when the microphone fails for another reason', async () => {
    setup({}, fakeRecorder({ refuse: new Error('boom') }));
    await userEvent.click(mic());
    await waitFor(() => expect(status()).toBe('The microphone could not start. Or choose Typing under Answer by.'));
  });

  it('shows a speech failure with Try again and Restart', async () => {
    let fail = true;
    const onRestart = vi.fn();
    const { user } = setup({ onRestart }, fakeRecorder(), () => (fail ? { status: 503, body: { error: { code: 'stt_failed', message: 'Speech to text stopped unexpectedly.' } } } : { body: recordingView() }));
    await user.click(mic());
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await waitFor(() => expect(status()).toBe('Speech to text stopped unexpectedly.'));
    await user.click(screen.getByRole('button', { name: 'Restart speech to text' }));
    expect(onRestart).toHaveBeenCalled();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toBeInTheDocument();
  });

  it('disables the mic with the reason when answering is blocked or speech to text is unavailable', () => {
    const { rerender } = setup({ blocked: 'The interviewer is replying…' });
    expect(mic()).toBeDisabled();
    expect(status()).toBe('The interviewer is replying…');
    rerender({ blocked: undefined, unavailable: 'Speech to text is not installed.' });
    expect(status()).toBe('Speech to text is not installed.');
    expect(screen.getByRole('link', { name: 'Set up speech to text in Settings' })).toHaveAttribute('href', '/settings#speech-title');
  });

  it('drops a recording when the session is paused', async () => {
    const { mic: fake, rerender, user } = setup();
    await user.click(mic());
    await screen.findByRole('button', { name: 'Stop recording' });
    rerender({ blocked: 'Paused. Press Resume to continue.' });
    await waitFor(() => expect(fake.log.cancels).toBe(1));
    expect(screen.queryByRole('button', { name: 'Stop recording' })).toBeNull();
  });
});

describe('hands-free', () => {
  it('listens when the interviewer finishes, stops after silence, and sends after the countdown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fake = fakeRecorder();
    const { onSend } = setup({ mode: 'hands-free' }, fake);
    await waitFor(() => expect(status()).toBe('Listening… stops after 3 s of silence. Press the mic to stop now.'));
    const feed = async (level: number, count: number) => {
      for (let i = 0; i < count; i += 1) {
        act(() => fake.level(level));
        await act(async () => void vi.advanceTimersByTime(100));
      }
    };
    await feed(0.005, 6);
    await feed(0.3, 10);
    await feed(0.005, 32);
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toBeInTheDocument();
    expect(screen.getByText(`Sending in ${COUNTDOWN_SEC}…`)).toBeInTheDocument();
    for (let i = 0; i <= COUNTDOWN_SEC; i += 1) await act(async () => void vi.advanceTimersByTime(1000));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith('Um, the launch slipped, you know.', 'rec-1'));
  });

  it('cancel auto-send leaves the answer in review', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fake = fakeRecorder();
    const { onSend, user } = setup({ mode: 'hands-free' }, fake);
    await waitFor(() => expect(fake.log.starts).toBe(1));
    await user.click(screen.getByRole('button', { name: 'Stop recording' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel auto-send' }));
    await act(async () => void vi.advanceTimersByTime(10_000));
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Review before sending' })).toBeInTheDocument();
  });

  it('listens only once per interviewer turn', async () => {
    const fake = fakeRecorder();
    const { rerender, user } = setup({ mode: 'hands-free' }, fake);
    await waitFor(() => expect(fake.log.starts).toBe(1));
    await user.click(screen.getByRole('button', { name: 'Stop recording' }));
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(fake.log.starts).toBe(1);
    rerender({ turnKey: 2 });
    await waitFor(() => expect(fake.log.starts).toBe(2));
  });
});

describe('with the interviewer voice (017)', () => {
  it('push to talk stops playback before the microphone opens', async () => {
    const order: string[] = [];
    const fake = fakeRecorder();
    const start = fake.recorder.start.bind(fake.recorder);
    fake.recorder.start = (onLevel) => (order.push('mic'), start(onLevel));
    const { user } = setup({ speaking: true, beforeRecord: () => order.push('stop speech') }, fake);
    await user.click(mic());
    await screen.findByRole('button', { name: 'Stop recording' });
    expect(order).toEqual(['stop speech', 'mic']);
  });

  it('hands-free waits while the interviewer speaks and listens when playback ends', async () => {
    const fake = fakeRecorder();
    const { rerender } = setup({ mode: 'hands-free', speaking: true }, fake);
    expect(status()).toBe('The interviewer is speaking…');
    await new Promise((r) => setTimeout(r, 20));
    expect(fake.log.starts).toBe(0);
    rerender({ speaking: false });
    await waitFor(() => expect(fake.log.starts).toBe(1));
  });

  it('pressing the mic in hands-free while speaking stops playback and listens', async () => {
    const stopSpeech = vi.fn();
    const fake = fakeRecorder();
    const { user } = setup({ mode: 'hands-free', speaking: true, beforeRecord: stopSpeech }, fake);
    await user.click(mic());
    await waitFor(() => expect(fake.log.starts).toBe(1));
    expect(stopSpeech).toHaveBeenCalled();
  });

  it('tells whether it is recording, so Replay can be disabled', async () => {
    const onRecording = vi.fn();
    const { user } = setup({ onRecording });
    await user.click(mic());
    await waitFor(() => expect(onRecording).toHaveBeenLastCalledWith(true));
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await waitFor(() => expect(onRecording).toHaveBeenLastCalledWith(false));
  });
});

describe('time to start (026, D-444)', () => {
  const words = [{ start: 1.5, end: 1.9, word: 'The' }, { start: 2, end: 2.4, word: 'launch' }];

  it('reports the push-to-talk press', async () => {
    const onAnswerStart = vi.fn();
    vi.spyOn(Date, 'now').mockReturnValue(5_000);
    const { user } = setup({ onAnswerStart });
    await user.click(mic());
    expect(onAnswerStart).toHaveBeenCalledWith(5_000);
    vi.restoreAllMocks();
  });

  it('reports the first heard word in hands free: the listening start plus its offset', async () => {
    const onAnswerStart = vi.fn();
    vi.spyOn(Date, 'now').mockReturnValue(10_000);
    const reply = () => ({ body: recordingView('The launch.', { transcript: { text: 'The launch.', durationSec: 3, segments: [], words, model: 'fake', device: 'fake', elapsedMs: 4 } }) });
    setup({ mode: 'hands-free', onAnswerStart }, fakeRecorder(), reply);
    await userEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await waitFor(() => expect(onAnswerStart).toHaveBeenCalledWith(11_500));
    expect(onAnswerStart).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('reports nothing in hands free when nothing was heard', async () => {
    const onAnswerStart = vi.fn();
    setup({ mode: 'hands-free', onAnswerStart }, fakeRecorder(), () => ({ body: recordingView('') }));
    await userEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
    await waitFor(() => expect(status()).toBe('Nothing was heard. Try again.'));
    expect(onAnswerStart).not.toHaveBeenCalled();
  });
});

describe('outside a session (027)', () => {
  const take = { transcript: recordingView('Plan my week.').transcript };

  it('uses the given transcriber and sends without a recording id', async () => {
    const transcribe = vi.fn(async () => ({ ok: true as const, data: take }));
    const { onSend, user, calls } = setup({ transcribe });
    await user.click(mic());
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toHaveValue('Plan my week.');
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob), 'audio/webm');
    expect(calls.some((c) => c.url.endsWith('/recordings'))).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(onSend).toHaveBeenCalledWith('Plan my week.', undefined);
  });

  it('takes the caller\'s wording for the region, mic, idle text, Send and the Typing hint', async () => {
    const transcribe = vi.fn(async () => ({ ok: true as const, data: take }));
    const copy = { region: 'Talk to the coach', start: 'Talk to the coach', send: 'Send', pushIdle: 'Hold the mic or Space to talk.', orType: 'Or choose Typing under Message by.' };
    const { user } = setup({ transcribe, copy });
    expect(screen.getByRole('region', { name: 'Talk to the coach' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Talk to the coach' }).querySelector('#voice-status')!.textContent).toBe('Hold the mic or Space to talk.');
    await user.click(screen.getByRole('button', { name: 'Talk to the coach' }));
    await user.click(await screen.findByRole('button', { name: 'Stop recording' }));
    expect(await screen.findByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('names the caller\'s Typing hint when the microphone is refused', async () => {
    const copy = { orType: 'Or choose Typing under Message by.' };
    setup({ copy }, fakeRecorder({ refuse: new Error('boom') }));
    await userEvent.click(mic());
    await waitFor(() => expect(status()).toBe('The microphone could not start. Or choose Typing under Message by.'));
  });
});

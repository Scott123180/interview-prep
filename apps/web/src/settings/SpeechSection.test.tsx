import type { SttView } from '@interview-prep/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { RecorderContext } from '../voice/index.ts';
import { fakeRecorder } from '../voice/testing.tsx';
import { SpeechSection } from './SpeechSection.tsx';

const view = (overrides: Partial<SttView> = {}, status: Partial<SttView['status']> = {}): SttView => ({
  testMode: false,
  status: { state: 'stopped', message: 'Stopped. It starts when you first record.', model: 'small', device: null, available: true, ...status },
  settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false },
  models: [{ id: 'tiny', label: 'Tiny', sizeMb: 75 }, { id: 'base', label: 'Base', sizeMb: 145 }, { id: 'small', label: 'Small', sizeMb: 480 }],
  personalFile: '/home/me/.config/interview-prep/stt.yaml',
  configErrors: [],
  fillers: ['um'],
  ...overrides,
});

function setup(first: SttView, replies: Record<string, () => { status?: number; body: unknown }> = {}, mic = fakeRecorder()) {
  const calls = stubFetch((call) => {
    const key = `${call.method} ${call.url}`;
    if (replies[key]) return replies[key]();
    if (key === 'GET /api/settings/stt') return { body: first };
    return undefined;
  });
  render(<RecorderContext.Provider value={mic.recorder}><SpeechSection /></RecorderContext.Provider>);
  return { calls, user: userEvent.setup() };
}

const region = () => screen.getByRole('region', { name: 'Speech to text' });
const status = () => within(region()).getByRole('status');

describe('Settings › Speech to text', () => {
  it('shows the status, the settings, the privacy statement and the files', async () => {
    setup(view());
    expect(await screen.findByText('Stopped. It starts when you first record.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Speech model' })).toHaveDisplayValue('Small (about 480 MB)');
    expect(screen.getByRole('combobox', { name: 'Device' })).toHaveDisplayValue('Automatic (GPU, else CPU)');
    expect(screen.getByRole('checkbox', { name: 'Start speech to text when the app starts' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Keep the audio of my answers (for replay)' })).not.toBeChecked();
    expect(screen.getByText(/Audio never leaves it and is never sent to an AI provider/)).toBeInTheDocument();
    expect(screen.getByText('/home/me/.config/interview-prep/stt.yaml')).toBeInTheDocument();
  });

  it('shows the setup command with Copy when the program is not installed', async () => {
    const { user } = setup(view({}, { state: 'not_installed', message: 'The speech program is not installed. Run this once:', command: 'uv sync --project /repo/sidecars/stt', available: false }));
    expect(await screen.findByText('uv sync --project /repo/sidecars/stt')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('uv sync --project /repo/sidecars/stt');
  });

  it('offers the model download when it is needed', async () => {
    const downloading = view({}, { state: 'downloading', message: 'Downloading the small model…' });
    const { calls, user } = setup(view({}, { state: 'download_needed', message: 'The small model is not downloaded yet.', downloadMb: 480 }), { 'POST /api/settings/stt/download': () => ({ body: downloading }) });
    await user.click(await screen.findByRole('button', { name: 'Download model (about 480 MB)' }));
    expect(calls.some((c) => c.url === '/api/settings/stt/download')).toBe(true);
    expect(await screen.findAllByText('Downloading the small model…')).not.toHaveLength(0);
  });

  it('saves a changed setting and says so', async () => {
    const saved = view({ settings: { model: 'base', device: 'auto', startAtLaunch: false, keepAudio: true } });
    const { calls, user } = setup(view(), { 'PUT /api/settings/stt': () => ({ body: saved }) });
    await user.click(await screen.findByRole('checkbox', { name: 'Keep the audio of my answers (for replay)' }));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ model: 'small', device: 'auto', startAtLaunch: false, keepAudio: true });
    await waitFor(() => expect(status()).toHaveTextContent('Saved: the audio of your answers is kept in the session folder.'));
    expect(screen.getByRole('combobox', { name: 'Speech model' })).toHaveDisplayValue('Base (about 145 MB)');
  });

  it('shows a refused save in the status', async () => {
    const { user } = setup(view(), { 'PUT /api/settings/stt': () => ({ status: 409, body: { error: { code: 'config_invalid', message: 'The speech settings file cannot be read.' } } }) });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Device' }), 'cpu');
    await waitFor(() => expect(status()).toHaveTextContent('The speech settings file cannot be read.'));
  });

  it('restarts the engine', async () => {
    const ready = view({}, { state: 'ready', message: 'Ready · small on the GPU', device: 'cuda' });
    const { user } = setup(view(), { 'POST /api/settings/stt/restart': () => ({ body: ready }) });
    await user.click(await screen.findByRole('button', { name: 'Restart' }));
    await waitFor(() => expect(status()).toHaveTextContent('Restarted. Ready · small on the GPU'));
  });

  it('tests the microphone: records, transcribes and shows what it heard', async () => {
    const transcript = { text: 'Testing one two.', durationSec: 1.5, segments: [], words: [], model: 'small', device: 'cuda', elapsedMs: 300 };
    const { calls, user } = setup(view(), { 'POST /api/stt/transcribe': () => ({ body: transcript }) });
    await user.click(await screen.findByRole('button', { name: 'Test microphone' }));
    await user.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(status()).toHaveTextContent(/^Heard: “Testing one two\.” \(\d+\.\d s\)$/));
    expect(calls.find((c) => c.url === '/api/stt/transcribe')?.body).toBeInstanceOf(Blob);
  });

  it('says so when the microphone is blocked', async () => {
    const { MicError } = await import('../voice/index.ts');
    const { user } = setup(view(), {}, fakeRecorder({ refuse: new MicError('blocked', "Microphone blocked. Allow it in the browser's site settings, or type your answer.") }));
    await user.click(await screen.findByRole('button', { name: 'Test microphone' }));
    await waitFor(() => expect(status()).toHaveTextContent('Microphone blocked.'));
  });

  it('marks test mode', async () => {
    setup(view({ testMode: true }, { state: 'ready', message: 'Ready (test mode)' }));
    expect(await screen.findByText('Test mode: speech to text uses the fake provider.')).toBeInTheDocument();
  });
});

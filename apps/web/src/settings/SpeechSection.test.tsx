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
  defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false },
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
    expect(screen.queryByRole('checkbox', { name: /Keep the audio/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '#privacy-title');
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
    const saved = view({ settings: { model: 'small', device: 'auto', startAtLaunch: true, keepAudio: false } });
    const { calls, user } = setup(view(), { 'PUT /api/settings/stt': () => ({ body: saved }) });
    await user.click(await screen.findByRole('checkbox', { name: 'Start speech to text when the app starts' }));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ startAtLaunch: true });
    await waitFor(() => expect(status()).toHaveTextContent('Saved: speech to text starts with the app.'));
    expect(screen.getByRole('checkbox', { name: 'Start speech to text when the app starts' })).toBeChecked();
  });

  it('shows a refused save in the status', async () => {
    const { user } = setup(view(), { 'PUT /api/settings/stt': () => ({ status: 409, body: { error: { code: 'config_invalid', message: 'The speech settings file cannot be read.' } } }) });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Device' }), 'cpu');
    await waitFor(() => expect(status()).toHaveTextContent('The speech settings file cannot be read.'));
  });

  it('shows no Restart while the engine is fine (025)', async () => {
    setup(view());
    await screen.findByText('Stopped. It starts when you first record.');
    expect(within(region()).queryByRole('button', { name: /Restart|Check again/ })).toBeNull();
  });

  it('offers Check again when not set up, and restarts with an explanation when it failed (025)', async () => {
    const ready = view({}, { state: 'ready', message: 'Ready · small on the GPU', device: 'cuda' });
    const { calls, user } = setup(view({}, { state: 'failed', message: 'Speech to text is not answering.', available: true }), { 'POST /api/settings/stt/restart': () => ({ body: ready }) });
    const restart = await screen.findByRole('button', { name: 'Restart speech to text' });
    expect(restart).toHaveAccessibleDescription(/Stops the local speech engine and starts it again/);
    await user.click(restart);
    await waitFor(() => expect(status()).toHaveTextContent('Restarted. Ready · small on the GPU'));
    expect(calls.some((c) => c.url === '/api/settings/stt/restart')).toBe(true);
  });

  it('shows the speech model download as a progress bar (025)', async () => {
    setup(view({}, { state: 'downloading', message: 'Downloading the small model… 120 of 480 MB', available: false, download: { receivedMb: 120, totalMb: 480 } }));
    const bar = await screen.findByRole('progressbar', { name: 'Speech model download' });
    expect(bar).toHaveAttribute('value', '120');
    expect(bar).toHaveAttribute('max', '480');
    expect(screen.getByText('Downloading the small model… 120 of 480 MB')).toBeInTheDocument();
  });

  it('says what the microphone test does, then what passed (025)', async () => {
    const transcript = { text: 'Testing one two.', durationSec: 1.5, segments: [], words: [], model: 'small', device: 'cuda', elapsedMs: 300 };
    const { calls, user } = setup(view(), { 'POST /api/stt/transcribe': () => ({ body: transcript }) });
    const button = await screen.findByRole('button', { name: 'Test microphone' });
    expect(button).toHaveAccessibleDescription('Records up to 5 seconds and turns it into text on this computer.');
    await user.click(button);
    await user.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(status()).toHaveTextContent(/^Passed: heard “Testing one two\.” in \d+\.\d s$/));
    expect(calls.find((c) => c.url === '/api/stt/transcribe')?.body).toBeInstanceOf(Blob);
  });

  it('fails the microphone test plainly when nothing was heard (025)', async () => {
    const transcript = { text: ' ', durationSec: 1.5, segments: [], words: [], model: 'small', device: 'cuda', elapsedMs: 300 };
    const { user } = setup(view(), { 'POST /api/stt/transcribe': () => ({ body: transcript }) });
    await user.click(await screen.findByRole('button', { name: 'Test microphone' }));
    await user.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(status()).toHaveTextContent(/^Failed: nothing was heard in \d+\.\d s\. Check the microphone\.$/));
  });

  it('restores model, device and start at launch after a confirmation (025)', async () => {
    const changed = view({ settings: { model: 'base', device: 'cpu', startAtLaunch: false, keepAudio: true } });
    const restored = view({ settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: true } });
    const { calls, user } = setup(changed, { 'POST /api/settings/stt/restore-defaults': () => ({ body: restored }) });
    await user.click(await screen.findByRole('button', { name: 'Restore defaults' }));
    const confirm = screen.getByRole('group', { name: 'Restore defaults?' });
    expect(within(confirm).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Speech model: Base → Small', 'Device: CPU → Automatic (GPU, else CPU)']);
    await user.click(within(confirm).getByRole('button', { name: 'Restore defaults' }));
    await waitFor(() => expect(status()).toHaveTextContent('Defaults restored: Speech model, Device.'));
    expect(calls.some((c) => c.method === 'POST' && c.url === '/api/settings/stt/restore-defaults')).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Speech model' })).toHaveDisplayValue('Small (about 480 MB)');
  });

  it('says the section uses the defaults when nothing changed (025)', async () => {
    setup(view({ settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: true } }));
    expect(await screen.findByText('Speech to text uses the defaults.')).toBeInTheDocument();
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

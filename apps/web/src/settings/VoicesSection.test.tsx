import type { TtsView } from '@interview-prep/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AudioOutputContext } from '../speech/index.ts';
import { noVoiceView, ttsView } from '../speech/fixtures.ts';
import { fakeOutput } from '../speech/testing.tsx';
import { stubFetch } from '../test/fakeApi.tsx';
import { VoicesSection } from './VoicesSection.tsx';

function setup(first: TtsView, replies: Record<string, () => { status?: number; body: unknown }> = {}) {
  const output = fakeOutput();
  const calls = stubFetch((call) => {
    const key = `${call.method} ${call.url}`;
    if (replies[key]) return replies[key]();
    if (key === 'GET /api/settings/tts') return { body: first };
    if (key === 'POST /api/tts/speak') return { body: {} };
    return undefined;
  });
  render(<MemoryRouter><AudioOutputContext.Provider value={output.output}><VoicesSection /></AudioOutputContext.Provider></MemoryRouter>);
  return { calls, output, user: userEvent.setup() };
}

const region = () => screen.getByRole('region', { name: 'Voices' });

describe('Settings › Voices', () => {
  it('shows the status, the role voices, the speed, the privacy statement and the files', async () => {
    setup(ttsView());
    expect(await screen.findByText('Ready')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Interviewer voice' })).toHaveDisplayValue('Automatic (Lessac · en_US · medium)');
    expect(screen.getByRole('combobox', { name: 'Coach voice' })).toHaveDisplayValue('Automatic (Amy · en_US · medium)');
    expect(screen.getByRole('slider', { name: 'Speech speed' })).toHaveValue('1');
    expect(screen.getByText('1.0×')).toBeInTheDocument();
    expect(screen.getByText(/Voices are made on this computer\. The text spoken and the audio never leave it\./)).toBeInTheDocument();
    expect(screen.getByText('/home/me/.config/interview-prep/tts.yaml')).toBeInTheDocument();
  });

  it('shows the setup command with Copy when voices are not set up', async () => {
    const { user } = setup(ttsView({ state: 'not_installed', message: "Voices aren't set up yet.", command: 'uv sync --project /repo/sidecars/tts', available: false }));
    expect(await screen.findByText('uv sync --project /repo/sidecars/tts')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('offers a voice download only on press and shows its progress', async () => {
    const downloading = noVoiceView();
    downloading.status = { ...downloading.status, state: 'downloading', message: 'Downloading en_US-lessac-medium… 0 of 63 MB', download: { voice: 'en_US-lessac-medium', receivedMb: 0, totalMb: 63 } };
    const { calls, user } = setup(noVoiceView(), { 'POST /api/settings/tts/download': () => ({ body: downloading }) });
    expect(await screen.findByRole('combobox', { name: 'Voice to download' })).toHaveDisplayValue('Lessac (US English, medium) · about 63 MB');
    expect(calls.some((c) => c.url.endsWith('/download'))).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Download voice (about 63 MB)' }));
    expect(calls.find((c) => c.url.endsWith('/download'))?.body).toEqual({ voice: 'en_US-lessac-medium' });
    expect(await within(region()).findAllByText('Downloading en_US-lessac-medium… 0 of 63 MB')).not.toHaveLength(0);
  });

  it('saves a role voice and the speed as patches', async () => {
    const saved = (patch: object) => ({ body: ttsView({}, { settings: { ...ttsView().settings, ...patch } }) });
    const { calls, user } = setup(ttsView(), { 'PUT /api/settings/tts': () => saved({ coachVoice: 'en_US-lessac-medium' }) });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Coach voice' }), 'en_US-lessac-medium');
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ coachVoice: 'en_US-lessac-medium' });
    expect(await screen.findByText('Saved: coach voice Lessac · en_US · medium.')).toBeInTheDocument();
  });

  it('saves the speed when the slider moves', async () => {
    const { calls } = setup(ttsView(), { 'PUT /api/settings/tts': () => ({ body: ttsView({}, { settings: { ...ttsView().settings, speed: 1.1 } }) }) });
    const slider = await screen.findByRole('slider', { name: 'Speech speed' });
    fireEvent.change(slider, { target: { value: '1.1' } });
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ speed: 1.1 }));
  });

  it('tests a role voice by speaking a sample', async () => {
    const { calls, output, user } = setup(ttsView());
    await user.click(await screen.findByRole('button', { name: 'Test coach voice' }));
    await waitFor(() => expect(output.log.plays).toBe(1));
    expect(calls.find((c) => c.url === '/api/tts/speak')?.body).toMatchObject({ role: 'coach' });
  });

  it('shows a role whose chosen voice is gone', async () => {
    setup(ttsView({ available: false, roles: { interviewer: { voice: null, problem: "The interviewer voice en_US-ryan-medium isn't installed. Pick another in Settings › Voices." }, coach: { voice: 'en_US-amy-medium', problem: null } } }, { settings: { ...ttsView().settings, interviewerVoice: 'en_US-ryan-medium' } }));
    expect(await screen.findByText(/The interviewer voice en_US-ryan-medium isn't installed/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Interviewer voice' })).toHaveDisplayValue('en_US-ryan-medium (not installed)');
  });
});

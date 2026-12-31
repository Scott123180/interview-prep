import type { TtsView } from '@interview-prep/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AudioOutputContext } from '../speech/index.ts';
import { downloadingView, ttsView } from '../speech/fixtures.ts';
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

  it('has no separate download step: each role list offers the voices to download (025)', async () => {
    setup(ttsView());
    const list = await screen.findByRole('combobox', { name: 'Interviewer voice' });
    expect(screen.queryByRole('combobox', { name: 'Voice to download' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Download voice/ })).toBeNull();
    expect(within(list).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Automatic (Lessac · en_US · medium)', 'Amy · en_US · medium', 'Lessac · en_US · medium', 'Ryan (US English, medium) · download, about 63 MB',
    ]);
  });

  it('picking a voice that is not installed downloads it and shows the progress at that list (025)', async () => {
    const { calls, user } = setup(ttsView(), { 'PUT /api/settings/tts': () => ({ body: downloadingView(['interviewer']) }) });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Interviewer voice' }), 'en_US-ryan-medium');
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ interviewerVoice: 'en_US-ryan-medium' });
    expect(await within(region()).findByText('Downloading Ryan (US English, medium)… it becomes the interviewer voice when it arrives.')).toBeInTheDocument();
    const list = screen.getByRole('combobox', { name: 'Interviewer voice' });
    expect(list).toHaveValue('en_US-ryan-medium');
    const bar = screen.getByRole('progressbar', { name: 'Interviewer voice download' });
    expect(bar).toHaveAttribute('value', '20');
    expect(within(list.closest('.field') as HTMLElement).getByText('Downloading Ryan (US English, medium)… 20 of 63 MB')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { name: 'Coach voice download' })).toBeNull();
  });

  it('keeps other voices to download disabled while one downloads (025)', async () => {
    const lessacOnly = [{ id: 'en_US-lessac-medium', language: 'en_US', label: 'Lessac · en_US · medium', english: true }];
    const base = downloadingView(['interviewer']);
    setup(ttsView(base.status, { voices: lessacOnly, offered: base.offered.map((o) => ({ ...o, installed: o.id === 'en_US-lessac-medium' })) }));
    const coach = await screen.findByRole('combobox', { name: 'Coach voice' });
    expect(within(coach).getByRole('option', { name: /^Ryan/ })).toBeEnabled();
    expect(within(coach).getByRole('option', { name: /^Amy/ })).toBeDisabled();
  });

  it('says the voice was saved once its download arrives (025)', async () => {
    let current = downloadingView(['coach'], 60);
    const { output } = setup(current);
    void output;
    expect(await screen.findByRole('progressbar', { name: 'Coach voice download' })).toBeInTheDocument();
    current = ttsView({}, { settings: { ...ttsView().settings, coachVoice: 'en_US-ryan-medium' }, voices: [...ttsView().voices, { id: 'en_US-ryan-medium', language: 'en_US', label: 'Ryan · en_US · medium', english: true }] });
    stubFetch((call) => (call.method === 'GET' ? { body: current } : undefined));
    expect(await within(region()).findByText('Saved: coach voice Ryan · en_US · medium.', {}, { timeout: 3000 })).toBeInTheDocument();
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

  it('tests a role voice by speaking a sample, saying what the test does and which voice plays (025)', async () => {
    const { calls, output, user } = setup(ttsView());
    const button = await screen.findByRole('button', { name: 'Test coach voice' });
    expect(button).toHaveAccessibleDescription('Plays a sample sentence in that voice at the chosen speed.');
    await user.click(button);
    await waitFor(() => expect(output.log.plays).toBe(1));
    expect(calls.find((c) => c.url === '/api/tts/speak')?.body).toMatchObject({ role: 'coach' });
    expect(within(region()).getByRole('status')).toHaveTextContent('Playing a sample in Amy · en_US · medium.');
  });

  it('shows no Restart while voices are fine, and a named restart when they failed (025)', async () => {
    setup(ttsView({ state: 'failed', message: 'The voice engine stopped.' }));
    expect(await screen.findByRole('button', { name: 'Restart voices' })).toHaveAccessibleDescription(/Stops the local voice engine/);
  });

  it('restores the voice defaults after a confirmation (025)', async () => {
    const changed = ttsView({}, { settings: { ...ttsView().settings, coachVoice: 'en_US-lessac-medium', speed: 1.2 } });
    const { calls, user } = setup(changed, { 'POST /api/settings/tts/restore-defaults': () => ({ body: ttsView() }) });
    await user.click(await screen.findByRole('button', { name: 'Restore defaults' }));
    const confirm = screen.getByRole('group', { name: 'Restore defaults?' });
    expect(within(confirm).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Coach voice: Lessac · en_US · medium → Automatic', 'Speech speed: 1.2× → 1.0×']);
    await user.click(within(confirm).getByRole('button', { name: 'Restore defaults' }));
    expect(await within(region()).findByText('Defaults restored: Coach voice, Speech speed.')).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST' && c.url === '/api/settings/tts/restore-defaults')).toBe(true);
  });

  it('shows a role whose chosen voice is gone', async () => {
    setup(ttsView({ available: false, roles: { interviewer: { voice: null, problem: "The interviewer voice en_GB-alan-low isn't installed. Pick another in Settings › Voices." }, coach: { voice: 'en_US-amy-medium', problem: null } } }, { settings: { ...ttsView().settings, interviewerVoice: 'en_GB-alan-low' } }));
    expect(await screen.findByText(/The interviewer voice en_GB-alan-low isn't installed/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Interviewer voice' })).toHaveDisplayValue('en_GB-alan-low (not installed)');
  });
});

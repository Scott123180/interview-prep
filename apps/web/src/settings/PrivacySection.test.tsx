import type { SavedAudio, SttView } from '@interview-prep/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { PrivacySection } from './PrivacySection.tsx';

const stt = (keepAudio: boolean): SttView => ({
  testMode: false,
  status: { state: 'stopped', message: 'Stopped.', model: 'small', device: null, available: true },
  settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio },
  models: [],
  personalFile: '/x/stt.yaml',
  configErrors: [],
  fillers: [],
  defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false },
});

function setup(saved: SavedAudio = { recordings: 3, sessions: 2, bytes: 2_500_000, running: 0 }, replies: Record<string, () => { status?: number; body: unknown }> = {}) {
  const calls = stubFetch((call) => {
    const key = `${call.method} ${call.url}`;
    if (replies[key]) return replies[key]();
    if (key === 'GET /api/settings/stt') return { body: stt(false) };
    if (key === 'GET /api/audio') return { body: saved };
    return undefined;
  });
  render(<PrivacySection />);
  return { calls, user: userEvent.setup() };
}

const region = () => screen.getByRole('region', { name: 'Privacy' });

describe('Settings › Privacy', () => {
  it('shows keep audio, the saved audio and what stays local or goes to the AI provider', async () => {
    setup();
    expect(await screen.findByText('Saved audio: 3 recordings in 2 sessions (2.4 MB)')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Keep the audio of my answers (for replay)' })).not.toBeChecked();
    const local = within(region()).getByRole('list', { name: 'Stays on this computer' });
    expect(local).toHaveTextContent(/voice recordings/);
    expect(local).toHaveTextContent(/interviewer and coach voices/);
    expect(within(region()).getByRole('list', { name: 'Goes to the AI provider' })).toHaveTextContent(/Never audio/);
  });

  it('saves keep audio as a patch', async () => {
    const { calls, user } = setup(undefined, { 'PUT /api/settings/stt': () => ({ body: stt(true) }) });
    await user.click(await screen.findByRole('checkbox', { name: 'Keep the audio of my answers (for replay)' }));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ keepAudio: true });
    expect(await within(region()).findByText('Saved: the audio of your answers is kept in the session folder.')).toBeInTheDocument();
  });

  it('asks before deleting all saved audio; Cancel does nothing', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { calls, user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Delete all saved audio' }));
    expect(confirm).toHaveBeenCalledWith('Delete all 3 saved recordings? This cannot be undone.');
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('says in the confirmation that a running session keeps its audio', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { user } = setup({ recordings: 3, sessions: 2, bytes: 10, running: 1 });
    await user.click(await screen.findByRole('button', { name: 'Delete all saved audio' }));
    expect(confirm).toHaveBeenCalledWith('Delete all 3 saved recordings? This cannot be undone. The audio of 1 running session is kept.');
  });

  it('deletes all saved audio after confirmation and says what was deleted', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    let deleted = false;
    const { user } = setup(undefined, {
      'DELETE /api/audio': () => ((deleted = true), { body: { deleted: 3, sessions: 2, skipped: 0 } }),
      'GET /api/audio': () => ({ body: deleted ? { recordings: 0, sessions: 0, bytes: 0 } : { recordings: 3, sessions: 2, bytes: 2_500_000 } }),
    });
    await user.click(await screen.findByRole('button', { name: 'Delete all saved audio' }));
    expect(await within(region()).findByText('Deleted 3 recordings from 2 sessions.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('No saved audio.')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Delete all saved audio' })).toBeDisabled();
  });

  it('says when a running session kept its audio', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = setup(undefined, { 'DELETE /api/audio': () => ({ body: { deleted: 2, sessions: 1, skipped: 1 } }) });
    await user.click(await screen.findByRole('button', { name: 'Delete all saved audio' }));
    expect(await within(region()).findByText('Deleted 2 recordings from 1 session. 1 running session was skipped; end it and try again.')).toBeInTheDocument();
  });
});

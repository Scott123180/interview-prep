import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { report } from '../feedback/fixtures.ts';
import { stubFetch } from '../test/fakeApi.tsx';
import { noVoiceView, ttsView } from './fixtures.ts';
import { ListenToFeedback } from './ListenToFeedback.tsx';
import { AudioOutputContext } from './output.ts';
import { fakeOutput } from './testing.tsx';

function setup(view = ttsView()) {
  const spoken: Array<{ text: string; role: string }> = [];
  stubFetch((call) => {
    if (call.url === '/api/settings/tts') return { body: view };
    if (call.url === '/api/tts/speak') return (spoken.push(call.body as { text: string; role: string }), { body: {} });
    return undefined;
  });
  const output = fakeOutput();
  render(<MemoryRouter><AudioOutputContext.Provider value={output.output}><ListenToFeedback report={report()} /></AudioOutputContext.Provider></MemoryRouter>);
  return { spoken, output, user: userEvent.setup() };
}

const region = () => screen.getByRole('region', { name: 'Listen to feedback' });

describe('ListenToFeedback', () => {
  it('reads the summary in the coach voice with progress, and stops', async () => {
    const { spoken, output, user } = setup();
    await user.click(await within(region()).findByRole('button', { name: 'Listen to feedback' }));
    await waitFor(() => expect(spoken).toHaveLength(7));
    expect(spoken.every((s) => s.role === 'coach')).toBe(true);
    await waitFor(() => expect(output.playing()).toBe(true));
    expect(screen.getByRole('progressbar', { name: 'Spoken summary progress' })).toHaveAttribute('value', '1');
    act(() => output.end());
    await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Spoken summary progress' })).toHaveAttribute('value', '2'));
    expect(screen.getByText('Sentence 2 of 7')).toBeInTheDocument();
    await user.click(within(region()).getByRole('button', { name: 'Stop' }));
    expect(within(region()).getByRole('button', { name: 'Listen to feedback' })).toBeInTheDocument();
    expect(output.playing()).toBe(false);
  });

  it('shows what is read', async () => {
    const { user } = setup();
    await user.click(await within(region()).findByText('Show what is read'));
    expect(within(region()).getByText('Hiring signal: Lean hire at Senior EM.')).toBeVisible();
  });

  it('is disabled with the reason and a Settings link when voices are unavailable', async () => {
    setup(noVoiceView());
    expect(await within(region()).findByText(/No English voice is installed/)).toBeInTheDocument();
    expect(within(region()).getByRole('button', { name: 'Listen to feedback' })).toBeDisabled();
    expect(within(region()).getByRole('link', { name: 'Set up voices in Settings' })).toHaveAttribute('href', '/settings#voices-title');
  });
});

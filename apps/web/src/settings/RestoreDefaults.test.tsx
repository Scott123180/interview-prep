import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DownloadProgress } from './DownloadProgress.tsx';
import { EngineActions } from './EngineActions.tsx';
import { RestoreDefaults } from './RestoreDefaults.tsx';

const changes = [
  { label: 'Grader', from: 'Claude · Sonnet 5.5 · effort high', to: 'Claude · Opus 5.5 · effort high' },
  { label: 'Interviewer', from: 'Gemini (agy) · Gemini Hydrogen · effort low', to: 'Claude · Opus 5.5 · effort low' },
];

describe('RestoreDefaults (025)', () => {
  it('offers nothing but a hint when everything uses the defaults', () => {
    render(<RestoreDefaults changes={[]} upToDate="Every job uses the defaults." onRestore={vi.fn()} />);
    expect(screen.getByText('Every job uses the defaults.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restore defaults' })).toBeNull();
  });

  it('asks first, listing each change and its default; Cancel changes nothing', async () => {
    const onRestore = vi.fn();
    const user = userEvent.setup();
    render(<RestoreDefaults changes={changes} upToDate="" onRestore={onRestore} />);
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }));
    const confirm = screen.getByRole('group', { name: 'Restore defaults?' });
    expect(within(confirm).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Grader: Claude · Sonnet 5.5 · effort high → Claude · Opus 5.5 · effort high',
      'Interviewer: Gemini (agy) · Gemini Hydrogen · effort low → Claude · Opus 5.5 · effort low',
    ]);
    expect(within(confirm).getByRole('button', { name: 'Restore defaults' })).toHaveFocus();
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(onRestore).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Restore defaults?' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Restore defaults' })).toHaveFocus();
  });

  it('restores once on confirm and closes', async () => {
    const onRestore = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<RestoreDefaults changes={changes} upToDate="" onRestore={onRestore} />);
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }));
    await user.click(within(screen.getByRole('group', { name: 'Restore defaults?' })).getByRole('button', { name: 'Restore defaults' }));
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('group', { name: 'Restore defaults?' })).toBeNull();
  });
});

describe('EngineActions (025)', () => {
  it('shows nothing while the engine is fine', () => {
    const { container } = render(<EngineActions engine="speech" state="ready" onRestart={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('offers Check again when the engine is not set up', async () => {
    const onRestart = vi.fn();
    render(<EngineActions engine="voices" state="not_installed" onRestart={onRestart} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Check again' }));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it('offers a named restart with what it does when the engine failed', () => {
    render(<EngineActions engine="speech" state="failed" onRestart={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Restart speech to text' })).toHaveAccessibleDescription('Stops the local speech engine and starts it again. Use it if speech to text stopped answering.');
    render(<EngineActions engine="voices" state="failed" onRestart={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Restart voices' })).toHaveAccessibleDescription('Stops the local voice engine and starts it again. Use it if voices stopped playing.');
  });
});

describe('DownloadProgress (025)', () => {
  it('shows a named progress bar with the MB received of the total', () => {
    render(<DownloadProgress label="Speech model download" receivedMb={120} totalMb={480} text="Downloading… 120 of 480 MB" />);
    const bar = screen.getByRole('progressbar', { name: 'Speech model download' });
    expect(bar).toHaveAttribute('value', '120');
    expect(bar).toHaveAttribute('max', '480');
    expect(screen.getByText('Downloading… 120 of 480 MB')).toBeInTheDocument();
  });
});

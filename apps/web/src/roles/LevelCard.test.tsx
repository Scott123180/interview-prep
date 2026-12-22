import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RoleDetail } from '@interview-prep/shared';
import { describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { CONFIRMED, detail, SUGGESTED } from './fixtures.ts';
import { LevelCard } from './LevelCard.tsx';

function show(shown: RoleDetail) {
  const user = userEvent.setup();
  const onUpdate = vi.fn();
  render(<LevelCard detail={shown} onUpdate={onUpdate} />);
  return { user, onUpdate, card: screen.getByRole('region', { name: 'Level' }) };
}

const steps = () => within(screen.getByRole('list', { name: 'Engineering manager scale' })).getAllByRole('listitem');
const current = () => steps().filter((li) => li.getAttribute('aria-current') === 'true').map((li) => li.textContent);

describe('Level card', () => {
  it('offers Suggest level and Set level when nothing is set, and says what is sent', () => {
    const { card } = show(detail());
    expect(card).toHaveTextContent('Their level: M2');
    expect(card).toHaveTextContent('Not set');
    expect(steps().map((li) => li.textContent)).toEqual(['EM', 'Senior EM', 'Director', 'Sr Director']);
    expect(current()).toEqual([]);
    expect(within(card).getByRole('button', { name: 'Suggest level' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Set level' })).toBeInTheDocument();
    expect(card).toHaveTextContent("Suggest level sends this role's company, title, level name and job description, with the app's scale, to Claude (claude-opus-5-5, medium effort). Nothing is looked up on the web.");
  });

  it('says a suggestion rests on the title alone without a level name or job description', () => {
    const { card } = show(detail({ levelName: null, jobDescription: null }));
    expect(card).toHaveTextContent('With no level name or job description, a suggestion rests on the title alone.');
    cleanup();
    show(detail({ jobDescription: 'Lead teams.' }));
    expect(screen.queryByText(/rests on the title alone/)).not.toBeInTheDocument();
  });

  it('suggests a level with a busy state and shows the answer', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const calls = stubFetch((call) => (call.url.endsWith('/level/suggest') ? { body: detail({ level: SUGGESTED }), gate } : undefined));
    const { user, onUpdate, card } = show(detail());
    await user.click(within(card).getByRole('button', { name: 'Suggest level' }));
    expect(within(card).getByRole('button', { name: 'Suggesting a level…' })).toBeDisabled();
    release();
    await vi.waitFor(() => expect(onUpdate).toHaveBeenCalledWith(detail({ level: SUGGESTED })));
    expect(calls[0]).toMatchObject({ method: 'POST', url: '/api/roles/northwind-senior-em/level/suggest' });
  });

  it('shows a suggestion with its confidence, rationale and evidence, and confirms it', async () => {
    stubFetch((call) => (call.method === 'PUT' ? { body: detail({ level: CONFIRMED }) } : undefined));
    const { user, onUpdate, card } = show(detail({ level: SUGGESTED }));
    expect(card).toHaveTextContent('Suggested · not confirmed');
    expect(current()).toEqual(['Senior EM']);
    expect(card).toHaveTextContent('confidence: high');
    expect(card).toHaveTextContent('Two teams is Senior EM scope.');
    expect(within(card).getByRole('list', { name: 'Evidence' })).toHaveTextContent('Job description: Lead 2 teams');
    expect(within(card).getByRole('list', { name: 'Evidence' })).toHaveTextContent('Their level name: M2 is the second manager level');
    await user.click(within(card).getByRole('button', { name: 'Confirm Senior EM' }));
    await vi.waitFor(() => expect(onUpdate).toHaveBeenCalledWith(detail({ level: CONFIRMED })));
  });

  it('picks another level with Change and confirms it', async () => {
    const calls = stubFetch((call) => (call.method === 'PUT' ? { body: detail({ level: { ...CONFIRMED, id: 'director', setBy: 'you' } }) } : undefined));
    const { user, card } = show(detail({ level: SUGGESTED }));
    await user.click(within(card).getByRole('button', { name: 'Change' }));
    const group = within(card).getByRole('radiogroup', { name: 'Pick the level' });
    expect(within(group).getByRole('radio', { name: /^Senior EM/ })).toBeChecked();
    await user.click(within(group).getByRole('radio', { name: /^Director/ }));
    await user.click(within(card).getByRole('button', { name: 'Confirm level' }));
    expect(calls[0]).toMatchObject({ method: 'PUT', url: '/api/roles/northwind-senior-em/level', body: { level: 'director' } });
  });

  it('shows a confirmed level with its effect, and a pending suggestion beside it', () => {
    show(detail({ level: CONFIRMED }));
    expect(screen.getByRole('region', { name: 'Level' })).toHaveTextContent('Confirmed ✓');
    expect(screen.getByText('Mocks for this role are graded at Senior EM.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suggest again' })).toBeInTheDocument();
  });

  it('keeps the confirmed level current while a newer suggestion waits', () => {
    const { card } = show(detail({ level: CONFIRMED, suggestion: { id: 'director', confidence: 'low', rationale: 'Maybe more.', evidence: [{ source: 'title', text: 'Senior' }], forLevelName: 'M2', at: SUGGESTED.at } }));
    expect(current()).toEqual(['Senior EM']);
    expect(card).toHaveTextContent('New suggestion: Director');
    expect(within(card).getByRole('button', { name: 'Confirm Director' })).toBeInTheDocument();
  });

  it('warns when the suggestion was made for another level name', () => {
    const { card } = show(detail({ level: SUGGESTED, levelName: 'M3' }, { stale: true }));
    expect(card).toHaveTextContent('This suggestion was made when their level name was "M2". Suggest again to use "M3".');
  });

  it('asks to pick again when the level is no longer on the scale', () => {
    const { card } = show(detail({ level: { ...CONFIRMED, id: 'gone' } }));
    expect(card).toHaveTextContent('The level "gone" is not on the app\'s scale any more. Pick a level again.');
  });

  it('shows the failure message with Try again, and changes nothing', async () => {
    stubFetch(() => ({ status: 502, body: { error: { code: 'ai_failed', message: "The Claude Code CLI isn't signed in." } } }));
    const { user, onUpdate, card } = show(detail());
    await user.click(within(card).getByRole('button', { name: 'Suggest level' }));
    expect(await within(card).findByRole('alert')).toHaveTextContent("The Claude Code CLI isn't signed in.");
    expect(within(card).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

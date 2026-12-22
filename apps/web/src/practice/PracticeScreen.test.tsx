import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { question, sessionView } from './fixtures.ts';
import { PracticeScreen } from './PracticeScreen.tsx';
import { renderAt, stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const open = (path = '/practice') => renderAt(path, '/practice', <PracticeScreen />);
const radio = (name: RegExp | string) => screen.getByRole('radio', { name });

describe('Practice screen', () => {
  it("opens on All options, with a Coach's pick tab that says it arrives in M4", async () => {
    stubApi();
    const { user } = open();

    expect(screen.getByRole('heading', { level: 1, name: 'Practice' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: "Coach's pick" }));
    expect(screen.getByText(/Recommendations from your coach arrive in M4/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See all options' }));
    expect(screen.getByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
  });

  it('offers the types, with system design and coding in M7 and the full loop in M8', async () => {
    stubApi();
    open();

    expect(await screen.findByRole('radio', { name: /^Behavioral/ })).toBeChecked();
    expect(radio(/^System design.*Coming in M7/)).toBeDisabled();
    expect(radio(/^Coding.*Coming in M7/)).toBeDisabled();
    expect(radio(/^Full loop.*Coming in M8/)).toBeDisabled();
    expect(radio(/^Open-ended/)).toBeEnabled();
  });

  it('groups the levels by track, offers generic level only, and the unavailable feedback and voice options', async () => {
    stubApi();
    open();

    const level = await screen.findByRole('group', { name: 'Level' });
    expect(within(within(level).getByRole('group', { name: 'Engineering manager' })).getByRole('radio', { name: 'Senior EM' })).toBeChecked();
    expect(radio('Generic level only')).toBeChecked();
    expect(screen.getByText(/Practice for a role arrives in M3/)).toBeInTheDocument();
    expect(radio(/^At the end/)).toBeChecked();
    expect(radio(/^After each answer.*later feature/)).toBeDisabled();
    expect(radio(/^Live coach hints.*M4/)).toBeDisabled();
    expect(radio(/^Typing/)).toBeChecked();
    expect(radio(/^Push to talk.*M5/)).toBeDisabled();
    expect(screen.getByText(/typed answers go to the AI provider set for the Interviewer job/)).toBeInTheDocument();
  });

  it("sets the pushback to the persona's own when the persona changes", async () => {
    stubApi();
    const { user } = open();

    expect(await screen.findByRole('radio', { name: 'Medium' })).toBeChecked();
    await user.click(radio(/^Bar raiser/));
    expect(radio('High')).toBeChecked();
    expect(screen.getByText('Probes every claim.')).toBeInTheDocument();
  });

  it('shows a subcategory, collection or question list for the chosen source', async () => {
    stubApi();
    const { user } = open();

    expect(await screen.findByRole('combobox', { name: 'Subcategory' })).toHaveValue('');
    await user.click(radio('Collection'));
    expect(screen.getByRole('combobox', { name: 'Collection' })).toHaveValue('smart:never-practiced');
    await user.click(radio('One question'));
    expect(await screen.findByRole('combobox', { name: 'Question' })).toHaveValue('peer');
    await user.click(radio('Random'));
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('starts the interview with the chosen setup and opens the live screen', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('radio', { name: '1 question' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));

    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium',
      source: { kind: 'category', subcategory: 'conflict' }, length: { kind: 'questions', count: 1 }, feedback: 'end',
    });
    expect(screen.getByTestId('location')).toHaveTextContent('/live/s-9');
  });

  it('shows a refusal next to the Start button', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 422, body: { error: { code: 'validation_failed', message: 'No questions match this choice.' } } } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Start interview' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No questions match this choice.');
  });

  it('links to Settings when there is no library to save the session in', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 409, body: { error: { code: 'no_library', message: 'Choose a library folder in Settings before saving.' } } } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Start interview' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a library folder in Settings');
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });

  it('still opens the form when the linked question is gone', async () => {
    stubApi();
    open('/practice?question=gone');

    expect(await screen.findByRole('button', { name: 'Start interview' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Category' })).toBeChecked();
  });

  it('prefills one question from ?question', async () => {
    stubApi(undefined, { '/api/questions/under': question({ id: 'under', title: 'Managing an underperformer', category: 'people-management' }) });
    open('/practice?question=under');

    expect(await screen.findByRole('radio', { name: /^People management/ })).toBeChecked();
    expect(radio('One question')).toBeChecked();
    expect(await screen.findByRole('combobox', { name: 'Question' })).toHaveValue('under');
  });

  it('explains when there are no interviewer personas and disables Start', async () => {
    stubApi(undefined, { '/api/personas': { personas: [] } });
    open();

    expect(await screen.findByText(/No interviewer personas found/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start interview' })).toBeDisabled();
  });
});

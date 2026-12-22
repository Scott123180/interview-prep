import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { bankView, storyView } from './fixtures.ts';
import { StoryEditorScreen } from './StoryEditorScreen.tsx';

afterEach(() => vi.unstubAllGlobals());

const editor = (entry: string) => renderRoute(entry, entry.startsWith('/story-bank/new') ? '/story-bank/new' : '/story-bank/:slug', <StoryEditorScreen />);

describe('StoryEditorScreen: new story', () => {
  it('preselects a competency, shows the live hint, checks fields and saves', async () => {
    const calls = stubFetch((c) => {
      if (c.url === '/api/stories' && c.method === 'GET') return { body: bankView() };
      if (c.url === '/api/stories' && c.method === 'POST') return { status: 201, body: storyView({ slug: 'new-one', title: 'New one' }) };
      return undefined;
    });
    const { user } = editor('/story-bank/new?competency=conflict');
    expect(await screen.findByRole('heading', { level: 1, name: 'New story' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Conflict' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ownership (Northwind Robotics)' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save story' }));
    expect(screen.getByText('Must not be empty.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Title'), 'New one');
    await user.type(screen.getByLabelText('Result'), 'It got better.');
    const hint = screen.getAllByRole('status')[0]!;
    expect(within(hint).getByText('3 words · aim for about 300 (two minutes)')).toBeInTheDocument();
    expect(within(hint).getByText('Missing: Situation, Task, Action')).toBeInTheDocument();
    expect(within(hint).getByText('Add a number to the result or a metric')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save story' }));
    expect(calls.find((c) => c.method === 'POST')!.body).toMatchObject({ input: { title: 'New one', result: 'It got better.', competencies: ['conflict'], strength: null } });
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/story-bank/new-one'));
  });

  it('prefills from a feedback answer and saves with its source', async () => {
    const draft = { input: { ...storyView().story, title: 'A hard conversation' }, source: 'feedback', sourceRef: 's1', from: 'Behavioral mock, 2026-12-21' };
    const calls = stubFetch((c) => {
      if (c.url === '/api/stories') return c.method === 'GET' ? { body: bankView() } : { status: 201, body: storyView() };
      if (c.url.startsWith('/api/stories/draft')) return { body: draft };
      return undefined;
    });
    const { user } = editor('/story-bank/new?session=s1&question=1');
    expect(await screen.findByText(/From your answer in the Behavioral mock, 2026-12-21/)).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('A hard conversation');
    await user.click(screen.getByRole('button', { name: 'Save story' }));
    expect(calls.find((c) => c.method === 'POST')!.body).toMatchObject({ source: 'feedback', sourceRef: 's1' });
  });
});

describe('StoryEditorScreen: a saved story', () => {
  it('shows its facts, saves changes, and rehearses only when saved', async () => {
    const calls = stubFetch((c) => {
      if (c.url === '/api/stories/on-call' && c.method === 'GET') return { body: storyView({ lastRehearsed: '2026-12-20' }, { rehearsals: { count: 2, lastScore: 3.5, lastSession: 's9' } }) };
      if (c.url === '/api/stories/on-call' && c.method === 'PUT') return { body: storyView({ title: 'Renamed' }) };
      if (c.url === '/api/stories/on-call/rehearse') return { status: 201, body: { session: { id: 'live-1' }, fallback: false, competency: 'performance' } };
      return undefined;
    });
    const { user } = editor('/story-bank/on-call');
    expect(await screen.findByText(/Last rehearsed: Dec 20, 2026 · Rehearsed 2 times · last score 3.5\/5/)).toBeInTheDocument();
    const rehearse = screen.getByRole('button', { name: 'Rehearse this story' });
    await user.type(screen.getByLabelText('Title'), ' x');
    expect(rehearse).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save story' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PUT')!.body).toMatchObject({ title: 'On-call turnaround x' });
    expect(rehearse).toBeEnabled();
  });
});

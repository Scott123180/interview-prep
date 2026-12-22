import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { bankView, makeStory } from './fixtures.ts';
import { StoryBankScreen } from './StoryBankScreen.tsx';

afterEach(() => vi.unstubAllGlobals());

const STORIES = [
  makeStory(),
  makeStory({ slug: 'migration', title: 'Migration', competencies: ['conflict', 'ownership'], result: 'It went fine.', tracks: ['ic'], draft: true }),
];

describe('StoryBankScreen', () => {
  it('shows the matrix with strong and partial cells, counts, gaps and weak spots, and the stories', async () => {
    stubFetch((c) => (c.url === '/api/stories' ? { body: bankView({ stories: STORIES }) } : undefined));
    renderRoute('/story-bank', '/story-bank', <StoryBankScreen />);
    const matrix = await screen.findByRole('table', { name: 'Stories by competency' });
    expect(within(matrix).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Story', 'Leadership', 'Conflict', 'Performance', 'OwnershipNorthwind Robotics']);
    const onCall = within(matrix).getByRole('row', { name: /On-call turnaround/ });
    expect(within(onCall).getByText('strong fit')).toBeInTheDocument();
    expect(within(within(matrix).getByRole('row', { name: /Migration/ })).getAllByText('partial fit')).toHaveLength(2);
    expect(within(within(matrix).getByRole('row', { name: /^Coverage/ })).getAllByRole('cell').map((c) => c.textContent)).toEqual(['0', '1', '1', '1']);
    const coverage = screen.getByRole('region', { name: 'Coverage' });
    expect(within(coverage).getByText('No story for Leadership')).toBeInTheDocument();
    expect(within(coverage).getByText('only partial stories for Conflict, Ownership')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Stories' });
    expect(within(list).getByText('Draft')).toBeInTheDocument();
    expect(within(list).getAllByText(/Last rehearsed: never/)).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'New story' })).toHaveAttribute('href', '/story-bank/new');
    expect(screen.getByText('2 stories')).toBeInTheDocument();
  });

  it('filters by search, competency and track, keeping the filters in the address', async () => {
    stubFetch((c) => (c.url === '/api/stories' ? { body: bankView({ stories: STORIES }) } : undefined));
    const { user } = renderRoute('/story-bank', '/story-bank', <StoryBankScreen />);
    const list = await screen.findByRole('list', { name: 'Stories' });
    await user.selectOptions(screen.getByLabelText('Track'), 'ic');
    expect(within(list).getAllByRole('link').map((l) => l.textContent)).toEqual(['Migration']);
    expect(screen.getByTestId('location')).toHaveTextContent('/story-bank?track=ic');
    await user.selectOptions(screen.getByLabelText('Track'), '');
    await user.type(screen.getByLabelText('Search stories'), 'WENT fine');
    expect(within(list).getAllByRole('link').map((l) => l.textContent)).toEqual(['Migration']);
  });

  it('still lists every competency for an empty bank', async () => {
    stubFetch((c) => (c.url === '/api/stories' ? { body: bankView({ stories: [] }) } : undefined));
    renderRoute('/story-bank', '/story-bank', <StoryBankScreen />);
    expect(await screen.findByText(/No stories yet/)).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
  });

  it('asks for a library folder without one', async () => {
    stubFetch((c) => (c.url === '/api/stories' ? { body: bankView({ library: false, stories: [] }) } : undefined));
    renderRoute('/story-bank', '/story-bank', <StoryBankScreen />);
    expect(await screen.findByRole('link', { name: 'Open Settings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'New story' })).toBeNull();
  });
});

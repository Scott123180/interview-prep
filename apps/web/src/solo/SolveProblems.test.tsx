import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runtimesView } from '../practice/fixtures.ts';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { problemsView, row } from './fixtures.ts';
import { soloFilters } from './prefs.ts';
import { SolveProblems } from './SolveProblems.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
  soloFilters.reset();
  localStorage.clear();
});

function open(view = problemsView(), path = '/practice?tab=solve') {
  stubFetch((call) => (call.url === '/api/solo/problems' ? { body: view } : call.url === '/api/coding/runtimes' ? { body: runtimesView(['go']) } : undefined));
  return renderRoute(path, '/practice', <SolveProblems />);
}
const titles = () => within(screen.getByRole('table', { name: 'Problems' })).getAllByRole('link').map((l) => l.textContent);

describe('Solve problems (036)', () => {
  it('lists the problems of my level with status, pattern, last attempt and best, and links each to the solving screen', async () => {
    open();
    expect(await screen.findByRole('table', { name: 'Problems' })).toBeInTheDocument();
    // Island count is for senior only: Only my level (Staff) hides it.
    expect(titles()).toEqual(['Two payments', 'Shortest route']);
    expect(screen.getByRole('checkbox', { name: 'Only my level (Staff)' })).toBeChecked();
    const first = screen.getAllByRole('row')[1]!;
    expect(first).toHaveTextContent('Solved');
    expect(first).toHaveTextContent('Dec 22 · Python');
    expect(first).toHaveTextContent('10:00 · 0 hints');
    expect(screen.getByRole('link', { name: 'Shortest route' })).toHaveAttribute('href', '/solo/b');
    expect(screen.getByRole('button', { name: 'Graphs 2' })).toBeInTheDocument();
  });

  it('filters by pattern, difficulty, status and search, and clears the filters', async () => {
    const { user } = open();
    await user.click(await screen.findByRole('checkbox', { name: 'Only my level (Staff)' }));
    expect(titles()).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Graphs 2' }));
    expect(titles()).toEqual(['Shortest route', 'Island count']);
    await user.click(within(screen.getByRole('group', { name: 'Difficulty' })).getByRole('button', { name: 'Easy' }));
    expect(titles()).toEqual(['Island count']);
    await user.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: 'Attempted' }));
    expect(screen.getByText('No problems match these filters.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search problems' }), 'route');
    expect(titles()).toEqual(['Shortest route']);
  });

  it('starts the next problem from the weakest pattern, easier first, and opens on ?pattern=', async () => {
    const { user } = open(problemsView({ level: null }), '/practice?tab=solve&pattern=graphs');
    expect(await screen.findByRole('button', { name: 'Graphs 2' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('checkbox', { name: /Only my level/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Start next problem' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/solo/c');
  });

  it('says when everything in the filter is solved, and remembers Solve in and Timer', async () => {
    const { user } = open(problemsView({ problems: [row('a', { status: 'solved' })] }));
    expect(await screen.findByText('All solved here. Try Hard, or another pattern.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start next problem' })).toBeDisabled();
    const solveIn = screen.getByRole('combobox', { name: 'Solve in' });
    expect(await within(solveIn).findByRole('option', { name: 'Go (not set up)' })).toBeInTheDocument();
    await user.selectOptions(solveIn, 'typescript');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Timer' }), 'countdown');
    expect(JSON.parse(localStorage.getItem('interview-prep.solo')!)).toEqual({ language: 'typescript', timer: 'countdown' });
  });

  it('shows progress by pattern, weakest first', async () => {
    open();
    const progress = await screen.findByRole('complementary', { name: 'Progress by pattern' });
    expect(within(progress).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Graphs0/2', 'Hashing1/1']);
    expect(progress).toHaveTextContent('1 of 3 solved');
  });
});

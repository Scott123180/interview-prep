import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuestionBankScreen } from './QuestionBankScreen.tsx';
import { question, renderAt, stubApi } from './testing.tsx';

const open = (query = '') => renderAt(`/question-bank${query}`, '/question-bank', <QuestionBankScreen />);

const rows = () => within(screen.getByRole('table', { name: 'Questions' })).getAllByRole('row').slice(1);
const rowTitles = () => rows().map((r) => within(r).getByRole('link').textContent);
const location = () => screen.getByTestId('location').textContent;

async function loaded() {
  await screen.findByRole('table', { name: 'Questions' });
  await waitFor(() => expect(rows().length).toBeGreaterThan(0));
}

describe('QuestionBankScreen: browsing (US1)', () => {
  it('shows the total, Add question, and the Categories tab selected by default', async () => {
    stubApi();
    open();

    expect(await screen.findByText('3 questions')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add question' })).toHaveAttribute('href', '/question-bank/new');
    expect(screen.getByRole('link', { name: 'Import' })).toHaveAttribute('href', '/question-bank/import');
    expect(screen.getByRole('tab', { name: 'Categories' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveAttribute('aria-selected', 'false');
  });

  it('shows one card per category in taxonomy order with counts and subcategory chips', async () => {
    stubApi();
    open();

    const cards = await screen.findAllByRole('group');
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual(['Behavioral', 'People management']);
    expect(within(cards[0]!).getByRole('button', { name: 'Behavioral, 2 questions' })).toBeInTheDocument();
    expect(within(cards[0]!).getByRole('button', { name: 'Conflict, 2 questions' })).toBeInTheDocument();
    expect(within(cards[0]!).getByRole('button', { name: 'Failure, 0 questions' })).toBeInTheDocument();
  });

  it('lists all questions with category names and sources, marking library copies', async () => {
    stubApi();
    open();
    await loaded();

    expect(screen.getByRole('heading', { level: 2, name: 'All questions' })).toBeInTheDocument();
    expect(rowTitles()).toEqual(['Peer conflict', 'Disagreeing with your manager', 'Managing an underperformer']);
    expect(within(rows()[2]!).getByText('People management › Performance')).toBeInTheDocument();
    expect(within(rows()[1]!).getByText('mine')).toBeInTheDocument();
    expect(within(rows()[2]!).getByText('built-in (your copy)')).toBeInTheDocument();
    expect(within(rows()[0]!).getByRole('link')).toHaveAttribute('href', '/question-bank/questions/peer');
  });

  it('marks reported research questions Unverified (018)', async () => {
    stubApi(undefined, { questions: [question({ id: 'r1', title: 'Why Northwind?', source: 'research', origin: 'library', verified: false, sourceUrl: 'https://reports.example/q' }), question()] });
    open();
    await loaded();
    const row = rows().find((r) => within(r).queryByText('Why Northwind?'))!;
    expect(within(row).getByText('Unverified')).toBeInTheDocument();
    expect(within(row).getByText('research')).toBeInTheDocument();
    expect(rows().filter((r) => within(r).queryByText('Unverified'))).toHaveLength(1);
  });

  it('lists a subcategory with its breadcrumb when its chip is chosen, and Clear returns to all', async () => {
    stubApi();
    const { user } = open();
    await loaded();

    await user.click(screen.getByRole('button', { name: 'Performance, 1 question' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'People management › Performance' })).toBeInTheDocument();
    await waitFor(() => expect(rowTitles()).toEqual(['Managing an underperformer']));
    expect(screen.getByRole('button', { name: 'Performance, 1 question' })).toHaveAttribute('aria-pressed', 'true');
    expect(location()).toBe('/question-bank?category=people-management&subcategory=performance');

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'All questions' })).toBeInTheDocument();
    await waitFor(() => expect(rows()).toHaveLength(3));
  });

  it('lists a whole category when its name is chosen', async () => {
    stubApi();
    const { user } = open();
    await loaded();

    await user.click(screen.getByRole('button', { name: 'Behavioral, 2 questions' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Behavioral' })).toBeInTheDocument();
    await waitFor(() => expect(rowTitles()).toEqual(['Peer conflict', 'Disagreeing with your manager']));
  });

  it('opens the view in the address', async () => {
    stubApi();
    open('?category=behavioral&subcategory=conflict');

    expect(await screen.findByRole('heading', { level: 2, name: 'Behavioral › Conflict' })).toBeInTheDocument();
    await waitFor(() => expect(rows()).toHaveLength(2));
  });

  it('says when nothing matches and offers Clear', async () => {
    stubApi();
    open('?category=behavioral&subcategory=failure');

    expect(await screen.findByText('No questions match.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('shows a loading state, then an error the server reports', async () => {
    stubApi((call) => (call.url.startsWith('/api/questions') ? { status: 500, body: { error: { code: 'internal_error', message: 'Disk on fire.' } } } : undefined));
    open();

    expect(screen.getByText('Loading questions…')).toBeInTheDocument();
    expect(await screen.findByText('Disk on fire.')).toBeInTheDocument();
  });
});

describe('QuestionBankScreen: search (US2)', () => {
  it('searches all questions, replacing the current filter', async () => {
    stubApi();
    const { user } = open('?category=behavioral');
    await loaded();

    await user.type(screen.getByRole('searchbox', { name: 'Search all questions' }), 'underperforming');

    expect(await screen.findByRole('heading', { level: 2, name: 'Search: "underperforming"' })).toBeInTheDocument();
    await waitFor(() => expect(rowTitles()).toEqual(['Managing an underperformer']));
    expect(location()).toBe('/question-bank?q=underperforming');
  });

  it('empties the search when a chip is chosen', async () => {
    stubApi();
    const { user } = open('?q=manager');
    await loaded();
    expect(screen.getByRole('searchbox', { name: 'Search all questions' })).toHaveValue('manager');

    await user.click(screen.getByRole('button', { name: 'Conflict, 2 questions' }));

    expect(screen.getByRole('searchbox', { name: 'Search all questions' })).toHaveValue('');
    expect(await screen.findByRole('heading', { level: 2, name: 'Behavioral › Conflict' })).toBeInTheDocument();
  });

  it('says when no question matches the search', async () => {
    stubApi();
    open('?q=zebra');

    expect(await screen.findByText('No questions match.')).toBeInTheDocument();
  });
});

describe('QuestionBankScreen: files with problems (US8)', () => {
  const issue = (severity: 'error' | 'warning', file: string) => ({ file, origin: 'library' as const, field: 'category', message: 'Unknown category "x".', severity });

  it('lists files with errors by file, field and message', async () => {
    stubApi(undefined, { issues: { issues: [issue('error', '/lib/questions/a.md'), issue('warning', '/lib/collections/c.yaml')], loadedAt: '' } });
    const { user } = open();

    await user.click(await screen.findByText('1 file has problems'));

    expect(screen.getByText('/lib/questions/a.md')).toBeVisible();
    expect(screen.getByText(/category: Unknown category "x"\./)).toBeVisible();
    expect(screen.queryByText('/lib/collections/c.yaml')).not.toBeInTheDocument();
  });

  it('shows no notice without errors', async () => {
    stubApi(undefined, { issues: { issues: [issue('warning', '/lib/c.yaml')], loadedAt: '' } });
    open();
    await loaded();

    expect(screen.queryByText(/has problems|have problems/)).not.toBeInTheDocument();
  });
});

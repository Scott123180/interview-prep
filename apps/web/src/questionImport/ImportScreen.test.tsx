import type { ImportResult, ImportRow, PreviewResponse, TaxonomyWithCounts } from '@interview-prep/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { researchView } from '../roles/research/fixtures.ts';
import { ImportScreen } from './ImportScreen.tsx';

const taxonomy: TaxonomyWithCounts = {
  total: 0,
  categories: [
    { id: 'behavioral', name: 'Behavioral', questionCount: 0, subcategories: [{ id: 'conflict', name: 'Conflict', questionCount: 0 }, { id: 'failure', name: 'Failure', questionCount: 0 }] },
    { id: 'coding', name: 'Coding', questionCount: 0, subcategories: [{ id: 'graphs', name: 'Graphs', questionCount: 0 }] },
  ],
};

const draft = (text: string, category?: string, subcategory?: string) => ({ text, tracks: ['em' as const, 'ic' as const], levels: [], tags: [], signals: [], followUps: [], ...(category ? { category, subcategory } : {}) });

const rows: ImportRow[] = [
  { key: 'r1', file: 'a.csv', location: 'row 2', status: 'new', draft: draft('A dispute at work', 'behavioral', 'conflict'), guess: 'keywords', errors: [] },
  { key: 'r2', file: 'a.csv', location: 'row 3', status: 'new', draft: { ...draft('Build order?', 'coding', 'graphs'), title: 'Build order' }, guess: 'file', errors: [] },
  { key: 'r3', file: 'a.csv', location: 'row 4', status: 'duplicate', draft: draft('Peer fight', 'behavioral', 'conflict'), guess: 'file', duplicateOf: { kind: 'question', id: 'peer', title: 'Peer conflict' }, errors: [] },
  { key: 'r4', file: 'a.csv', location: 'row 5', status: 'duplicate', draft: draft('A dispute at work!', 'behavioral', 'conflict'), guess: 'keywords', duplicateOf: { kind: 'row', key: 'r1', label: 'a.csv row 2' }, errors: [] },
  { key: 'r5', file: 'a.csv', location: 'row 6', status: 'needs-category', draft: draft('First ninety days?'), guess: 'none', errors: [] },
  { key: 'r6', file: 'a.csv', location: 'row 7', status: 'error', errors: [{ field: 'text', message: 'Missing question text.' }] },
  { key: 'r7', file: 'notes.txt', status: 'skipped', errors: [{ message: 'Not a .md, .yaml, .yml, .json or .csv file.' }] },
];
const preview: PreviewResponse = { rows, fileCount: 1, questionCount: 5 };
const result: ImportResult = {
  collection: { id: 'imported-a-csv-2026-12-21', name: 'Imported: a.csv (2026-12-21)', kind: 'hand', questionCount: 2, editable: true, deletable: true },
  questions: [{ id: 'a', title: 'A dispute at work', path: 'questions/behavioral/failure/a.md' }, { id: 'b', title: 'Build order', path: 'questions/coding/graphs/b.md' }],
  folders: ['questions/behavioral/failure', 'questions/coding/graphs'],
};

type Reply = { status?: number; body: unknown };
interface Call {
  url: string;
  body: unknown;
}

const AI = { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' };
const INBOX_PREVIEW = '/api/inbox/items/2026-12-21-hi/suggestions/s4/preview';
const RESEARCH_QUESTIONS = '/api/roles/northwind-senior-em/research/questions';

function stubFetch(confirm: Reply = { status: 201, body: result }, previewReply: Reply = { body: preview }, pasteReply: Reply = { body: { preview, dropped: 2, ai: AI } }) {
  const calls: Call[] = [];
  const json = ({ status = 200, body }: Reply) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (url === '/api/taxonomy') return json({ body: taxonomy });
    if (url === '/api/import/preview') return json(previewReply);
    if (url === '/api/import/paste') return json(init?.method === 'POST' ? pasteReply : { body: { extraction: AI } });
    if (url === INBOX_PREVIEW) return json({ body: { source: 'Re: Phone screen', preview } });
    if (url.endsWith('/imported')) return json({ body: {} });
    if (url === RESEARCH_QUESTIONS && init?.method !== 'POST') return json({ body: { source: 'Northwind Robotics research', preview } });
    if (url === RESEARCH_QUESTIONS) return json({ status: 201, body: { collection: { ...result.collection, id: 'reported-northwind', name: 'Reported: Northwind Robotics' }, questions: result.questions, research: researchView() } });
    return json(confirm);
  }));
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function open(entry = '/question-bank/import') {
  // applyAccept off: the picker's accept list is a hint; a person can still choose "All files".
  const user = userEvent.setup({ applyAccept: false });
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/question-bank/import" element={<ImportScreen />} />
        <Route path="*" element={<p>Elsewhere</p>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
  return user;
}

const csv = () => new File(['text\nA dispute at work'], 'a.csv', { type: 'text/csv' });
const steps = () => within(screen.getByRole('list', { name: 'Import steps' })).getAllByRole('listitem');
const table = () => screen.getByRole('table', { name: 'Questions found' });

async function toReview(user: ReturnType<typeof open>) {
  await user.upload(screen.getByLabelText('Choose files'), [csv(), new File(['hi'], 'notes.txt')]);
  await user.click(screen.getByRole('button', { name: 'Read files' }));
  await screen.findByRole('heading', { level: 2, name: '2 · Review' });
}

describe('ImportScreen: choose source (US1)', () => {
  it('opens on step 1 with the pickers, the file format and the paste note', () => {
    stubFetch();
    open();

    expect(screen.getByRole('heading', { level: 1, name: 'Import questions' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Question bank' })).toHaveAttribute('href', '/question-bank');
    expect(steps().map((s) => s.textContent)).toEqual(['1 · Choose source', '2 · Review', '3 · Done']);
    expect(steps()[0]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByLabelText('Choose files')).toHaveAttribute('multiple');
    expect(screen.getByLabelText('Choose a folder')).toHaveAttribute('webkitdirectory');
    expect(screen.getByRole('region', { name: 'File format' })).toHaveTextContent('follow_ups');
    expect(screen.getByRole('heading', { level: 3, name: 'Or paste text' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Find questions' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Read files' })).toBeDisabled();
  });

  it('finds questions in pasted text and opens the review with the left-out note (010)', async () => {
    const calls = stubFetch();
    const user = open();
    expect(await screen.findByText('Find questions sends the text to Claude (claude-opus-5-5, low effort). Nothing is sent until you press Find questions.')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Paste text' }), 'They asked about conflict.');
    await user.click(screen.getByRole('button', { name: 'Find questions' }));
    expect(await screen.findByText(/Found 5 questions in pasted text\. 2 were left out because their quotes are not in the text\./)).toBeInTheDocument();
    expect(calls.find((c) => c.url === '/api/import/paste' && c.body)?.body).toEqual({ text: 'They asked about conflict.' });
    await user.click(screen.getByRole('button', { name: /^Import \d+ questions?$/ }));
    await screen.findByRole('heading', { name: /Imported/ });
    expect(calls.find((c) => c.url === '/api/import')?.body).toMatchObject({ source: 'pasted text' });
  });

  it('keeps step 1 with the message when finding questions fails (010)', async () => {
    stubFetch(undefined, undefined, { status: 502, body: { error: { code: 'ai_failed', message: 'Sign in to Claude, then try again.' } } });
    const user = open();
    await user.type(screen.getByRole('textbox', { name: 'Paste text' }), 'Notes');
    await user.click(screen.getByRole('button', { name: 'Find questions' }));
    expect(await screen.findByText('Sign in to Claude, then try again.')).toBeInTheDocument();
    expect(steps()[0]).toHaveAttribute('aria-current', 'step');
  });

  it('opens an inbox suggestion at the review step and records the import there (010)', async () => {
    const calls = stubFetch();
    const user = open('/question-bank/import?inbox=2026-12-21-hi&suggestion=s4');
    expect(await screen.findByText(/Found 5 questions in “Re: Phone screen”\./)).toBeInTheDocument();
    expect(steps()[1]).toHaveAttribute('aria-current', 'step');
    await user.click(screen.getByRole('button', { name: /^Import \d+ questions?$/ }));
    expect(await screen.findByRole('link', { name: 'Back to inbox' })).toHaveAttribute('href', '/inbox');
    expect(calls.find((c) => c.url === '/api/import')?.body).toMatchObject({ source: 'Re: Phone screen' });
    expect(calls.find((c) => c.url.endsWith('/imported'))).toEqual({ url: '/api/inbox/items/2026-12-21-hi/suggestions/s4/imported', body: { collection: result.collection.id } });
  });

  it("opens a role's reported questions at the review step and imports them through research (018)", async () => {
    const calls = stubFetch();
    const user = open('/question-bank/import?research=northwind-senior-em');
    expect(await screen.findByText(/Found 5 questions in “Northwind Robotics research”\./)).toBeInTheDocument();
    expect(steps()[1]).toHaveAttribute('aria-current', 'step');
    await user.click(screen.getByRole('button', { name: /^Import \d+ questions?$/ }));
    expect(await screen.findByText(/Added to the collection “Reported: Northwind Robotics”/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to research' })).toHaveAttribute('href', '/roles/northwind-senior-em?tab=research');
    expect(screen.getByText('questions/behavioral/failure')).toBeInTheDocument();
    expect(calls.find((c) => c.url === '/api/import')).toBeUndefined();
    expect(calls.filter((c) => c.url === RESEARCH_QUESTIONS).at(-1)?.body).toMatchObject({ items: expect.any(Array) });
  });

  it('lists the chosen files without hidden ones, and Clear empties the list', async () => {
    stubFetch();
    const user = open();

    await user.upload(screen.getByLabelText('Choose files'), [csv(), new File(['x'], '.DS_Store')]);

    expect(within(screen.getByRole('list', { name: 'Chosen files' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['a.csv']);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByRole('list', { name: 'Chosen files' })).not.toBeInTheDocument();
  });

  it('keeps folder paths of files picked as a folder (US5)', async () => {
    stubFetch();
    const user = open();
    const inFolder = csv();
    Object.defineProperty(inFolder, 'webkitRelativePath', { value: 'notes/sub/a.csv' });

    await user.upload(screen.getByLabelText('Choose a folder'), [inFolder]);

    expect(screen.getByRole('list', { name: 'Chosen files' })).toHaveTextContent('notes/sub/a.csv');
  });

  it('accepts files dropped on the drop zone (US5)', () => {
    stubFetch();
    open();

    fireEvent.drop(screen.getByRole('region', { name: 'Drop files here' }), { dataTransfer: { files: [csv()] } });

    expect(screen.getByRole('list', { name: 'Chosen files' })).toHaveTextContent('a.csv');
  });

  it('reads the files and shows what was found, moving focus to the step', async () => {
    const calls = stubFetch();
    const user = open();

    await toReview(user);

    expect(calls.find((c) => c.url === '/api/import/preview')?.body).toEqual({ files: [{ path: 'a.csv', size: 22, text: 'text\nA dispute at work' }, { path: 'notes.txt', size: 2 }] });
    expect(screen.getByRole('heading', { level: 2, name: '2 · Review' })).toHaveFocus();
    expect(steps()[1]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/^Found 5 questions in 1 file\./)).toBeInTheDocument();
    const first = within(table()).getByRole('row', { name: /a\.csv, row 2/ });
    expect(within(first).getByRole('checkbox', { name: 'Import A dispute at work' })).toBeChecked();
    expect(within(first).getByRole('combobox', { name: 'Category for A dispute at work' })).toHaveValue('behavioral/conflict');
    expect(within(first).getByText('New · category guessed')).toBeInTheDocument();
    expect(within(table()).getByRole('row', { name: /Build order/ })).toHaveTextContent('New · category from file');
  });

  it('says so when a chosen file can no longer be read, and lets the person try again', async () => {
    stubFetch();
    const user = open();
    const gone = csv();
    gone.text = () => Promise.reject(new Error('NotReadableError'));

    await user.upload(screen.getByLabelText('Choose files'), [gone]);
    await user.click(screen.getByRole('button', { name: 'Read files' }));

    expect(await screen.findByRole('status')).toHaveTextContent('A chosen file could not be read. Choose the files again.');
    expect(screen.getByRole('button', { name: 'Read files' })).toBeEnabled();
  });

  it('shows a refusal from the server and stays on step 1', async () => {
    stubFetch(undefined, { status: 413, body: { error: { code: 'too_large', message: 'Too many questions.' } } });
    const user = open();

    await user.upload(screen.getByLabelText('Choose files'), [csv()]);
    await user.click(screen.getByRole('button', { name: 'Read files' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Too many questions.');
    expect(steps()[0]).toHaveAttribute('aria-current', 'step');
  });
});

describe('ImportScreen: duplicates and errors (US3, US4)', () => {
  it('leaves duplicates unchecked, saying what they match', async () => {
    stubFetch();
    const user = open();
    await toReview(user);

    const existing = within(table()).getByRole('row', { name: /a\.csv, row 4/ });
    expect(within(existing).getByRole('checkbox')).not.toBeChecked();
    expect(existing).toHaveTextContent('Duplicate of “Peer conflict”');
    expect(within(table()).getByRole('row', { name: /a\.csv, row 5/ })).toHaveTextContent('Same as a.csv row 2');
  });

  it('lists errors and skipped files with their file, row and field, and nothing to check', async () => {
    stubFetch();
    const user = open();
    await toReview(user);

    const error = within(table()).getByRole('row', { name: /a\.csv, row 7/ });
    expect(error).toHaveTextContent('a.csv, row 7: text — Missing question text.');
    expect(within(error).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(error).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(table()).getByRole('row', { name: /notes\.txt/ })).toHaveTextContent('notes.txt: Not a .md, .yaml, .yml, .json or .csv file.');
  });

  it('needs a category before a row can be checked; picking one checks it', async () => {
    stubFetch();
    const user = open();
    await toReview(user);

    const row = within(table()).getByRole('row', { name: /a\.csv, row 6/ });
    const box = within(row).getByRole('checkbox', { name: 'Import First ninety days?' });
    expect(row).toHaveTextContent('Needs a category');
    expect(box).toBeDisabled();

    await user.selectOptions(within(row).getByRole('combobox', { name: 'Category for First ninety days?' }), 'coding/graphs');

    expect(box).toBeEnabled();
    expect(box).toBeChecked();
    expect(screen.getByRole('button', { name: 'Import 3 questions' })).toBeEnabled();
  });
});

describe('ImportScreen: confirm (US2)', () => {
  it('imports the checked rows with their categories and shows what happened', async () => {
    const calls = stubFetch();
    const user = open();
    await toReview(user);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Category for A dispute at work' }), 'behavioral/failure');
    await user.click(screen.getByRole('button', { name: 'Import 2 questions' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Imported 2 questions.' })).toHaveFocus();
    const sent = calls.find((c) => c.url === '/api/import')?.body as { source: string; items: { draft: { text: string; category: string; subcategory: string } }[] };
    expect(sent.source).toBe('a.csv and 1 more');
    expect(sent.items.map((i) => [i.draft.text, i.draft.category, i.draft.subcategory])).toEqual([
      ['A dispute at work', 'behavioral', 'failure'],
      ['Build order?', 'coding', 'graphs'],
    ]);
    expect(screen.getByText('Skipped 2 duplicates, 1 row with errors, 1 unchecked question and 1 file of another type.')).toBeInTheDocument();
    expect(screen.getByText('questions/coding/graphs')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View in question bank' })).toHaveAttribute('href', '/question-bank?tab=collections&collection=imported-a-csv-2026-12-21');
  });

  it('checks a duplicate to keep both', async () => {
    const calls = stubFetch();
    const user = open();
    await toReview(user);

    await user.click(screen.getByRole('checkbox', { name: 'Import Peer fight' }));
    await user.click(screen.getByRole('button', { name: 'Import 3 questions' }));

    await screen.findByRole('heading', { level: 2, name: 'Imported 2 questions.' });
    const sent = calls.find((c) => c.url === '/api/import')?.body as { items: unknown[] };
    expect(sent.items).toHaveLength(3);
  });

  it('disables the import with nothing checked', async () => {
    stubFetch();
    const user = open();
    await toReview(user);

    await user.click(screen.getByRole('checkbox', { name: 'Import A dispute at work' }));
    await user.click(screen.getByRole('checkbox', { name: 'Import Build order' }));

    expect(screen.getByRole('button', { name: 'Import 0 questions' })).toBeDisabled();
  });

  it('keeps the review open with the problem when the import is refused', async () => {
    stubFetch({ status: 422, body: { error: { code: 'validation_failed', message: 'Fix the highlighted fields; nothing was saved.', fields: [{ field: 'items.1.levels', message: 'Unknown level.' }] } } });
    const user = open();
    await toReview(user);

    await user.click(screen.getByRole('button', { name: 'Import 2 questions' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Nothing was imported. Build order: levels — Unknown level.');
    expect(steps()[1]).toHaveAttribute('aria-current', 'step');
  });

  it('goes back to step 1 keeping the files, and Import more starts over', async () => {
    stubFetch();
    const user = open();
    await toReview(user);

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('list', { name: 'Chosen files' })).toHaveTextContent('a.csv');

    await user.click(screen.getByRole('button', { name: 'Read files' }));
    await user.click(await screen.findByRole('button', { name: 'Import 2 questions' }));
    await user.click(await screen.findByRole('button', { name: 'Import more' }));

    expect(screen.getByRole('heading', { level: 2, name: '1 · Choose source' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Chosen files' })).not.toBeInTheDocument();
  });
});

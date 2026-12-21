import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { describe, expect, it } from 'vitest';
import { QuestionFormScreen } from './QuestionFormScreen.tsx';
import { type Call, question, renderAt, stubApi } from './testing.tsx';

const saved = question({ id: 'missed-deadline', title: 'Missed deadline', origin: 'library', source: 'mine', path: 'questions/behavioral/failure/missed-deadline.md' });
const detail = <Route path="/question-bank/questions/:id" element={<p>Detail screen</p>} />;

const openNew = (query = '') => renderAt(`/question-bank/new${query}`, '/question-bank/new', <QuestionFormScreen />, detail);
const openEdit = (id: string) => renderAt(`/question-bank/questions/${id}/edit`, '/question-bank/questions/:id/edit', <QuestionFormScreen />, detail);

const answerWrites = (reply: (call: Call) => { status?: number; body: unknown } | undefined) => stubApi((call) => (call.method === 'POST' || call.method === 'PUT' ? reply(call) : undefined));
const written = (calls: Call[]) => calls.filter((c) => c.method === 'POST' || c.method === 'PUT');

describe('QuestionFormScreen: add (US3)', () => {
  it('labels every field, with subcategories that follow the category and levels grouped by track', async () => {
    stubApi();
    const { user } = openNew();

    expect(await screen.findByRole('heading', { level: 1, name: 'Add question' })).toBeInTheDocument();
    for (const name of ['Title', 'Question text', 'Category', 'Subcategory', 'Difficulty', 'Tags', 'Signals', 'Follow-ups']) expect(screen.getByLabelText(name)).toBeInTheDocument();
    const subcategory = await screen.findByRole('combobox', { name: 'Subcategory' });
    expect(within(subcategory).getAllByRole('option').map((o) => o.textContent)).toEqual(['Conflict', 'Failure']);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'People management');

    expect(within(subcategory).getAllByRole('option').map((o) => o.textContent)).toEqual(['Performance']);
    const tracks = screen.getByRole('group', { name: 'Tracks' });
    expect(within(tracks).getByRole('checkbox', { name: 'EM' })).toBeChecked();
    expect(within(tracks).getByRole('checkbox', { name: 'IC' })).toBeChecked();
    expect(within(screen.getByRole('group', { name: 'Engineering manager levels' })).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent)).toEqual(['EM', 'Senior EM']);
  });

  it('starts in the category and subcategory given in the address', async () => {
    stubApi();
    openNew('?category=behavioral&subcategory=failure');

    expect(await screen.findByRole('combobox', { name: 'Subcategory' })).toHaveValue('failure');
  });

  it('saves the draft and opens the new question with where it was saved', async () => {
    const { calls } = answerWrites(() => ({ status: 201, body: saved }));
    const { user } = openNew();
    await screen.findByRole('combobox', { name: 'Subcategory' });

    await user.type(screen.getByLabelText('Title'), 'Missed deadline');
    await user.type(screen.getByLabelText('Question text'), 'Tell me about a missed deadline.');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'Failure');
    await user.click(within(screen.getByRole('group', { name: 'Tracks' })).getByRole('checkbox', { name: 'IC' }));
    await user.click(screen.getByRole('checkbox', { name: 'Senior EM' }));
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'hard');
    await user.type(screen.getByLabelText('Tags'), 'deadlines, , communication');
    await user.type(screen.getByLabelText('Signals'), 'Raised the risk early{Enter}{Enter}Owned the miss');
    await user.type(screen.getByLabelText('Follow-ups'), 'What then?');
    await user.click(screen.getByRole('button', { name: 'Save question' }));

    expect(await screen.findByText('Detail screen')).toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/question-bank/questions/missed-deadline');
    expect(written(calls)).toEqual([{
      method: 'POST',
      url: '/api/questions',
      body: { title: 'Missed deadline', text: 'Tell me about a missed deadline.', category: 'behavioral', subcategory: 'failure', tracks: ['em'], levels: ['senior_em'], difficulty: 'hard', tags: ['deadlines', 'communication'], signals: ['Raised the risk early', 'Owned the miss'], followUps: ['What then?'] },
    }]);
  });

  it('marks an empty text and a missing track next to their fields, focuses the first, and sends nothing', async () => {
    const { calls } = stubApi();
    const { user } = openNew();
    await screen.findByRole('combobox', { name: 'Subcategory' });
    const tracks = within(screen.getByRole('group', { name: 'Tracks' }));
    await user.click(tracks.getByRole('checkbox', { name: 'EM' }));
    await user.click(tracks.getByRole('checkbox', { name: 'IC' }));

    await user.click(screen.getByRole('button', { name: 'Save question' }));

    const text = screen.getByLabelText('Question text');
    expect(text).toHaveAttribute('aria-invalid', 'true');
    expect(text).toHaveAccessibleDescription(/Write the question/);
    expect(text).toHaveFocus();
    expect(screen.getByText('Choose at least one track.')).toBeInTheDocument();
    expect(written(calls)).toEqual([]);
  });

  it('shows the server field errors next to their fields', async () => {
    answerWrites(() => ({ status: 422, body: { error: { code: 'validation_failed', message: 'Fix the highlighted fields; nothing was saved.', fields: [{ field: 'levels', message: 'Unknown level "cto".' }] } } }));
    const { user } = openNew();
    await screen.findByRole('combobox', { name: 'Subcategory' });
    await user.type(screen.getByLabelText('Question text'), 'Why?');

    await user.click(screen.getByRole('button', { name: 'Save question' }));

    expect(await screen.findByText('Unknown level "cto".')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Fix the highlighted fields; nothing was saved.');
    expect(screen.getByRole('group', { name: 'Levels' })).toHaveAccessibleDescription(/Unknown level "cto"\./);
  });

  it('keeps the values when saving fails', async () => {
    answerWrites(() => ({ status: 422, body: { error: { code: 'not_writable', message: 'The folder /lib cannot be written.' } } }));
    const { user } = openNew();
    await screen.findByRole('combobox', { name: 'Subcategory' });
    await user.type(screen.getByLabelText('Question text'), 'Why?');

    await user.click(screen.getByRole('button', { name: 'Save question' }));

    expect(await screen.findByText('The folder /lib cannot be written.')).toBeInTheDocument();
    expect(screen.getByLabelText('Question text')).toHaveValue('Why?');
  });

  it('cancels back to the question bank', async () => {
    stubApi();
    openNew();

    expect(await screen.findByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/question-bank');
  });
});

describe('QuestionFormScreen: edit (US4)', () => {
  const existing = question({ id: 'peer', title: 'Peer conflict', tracks: ['ic'], levels: ['senior'], difficulty: 'easy', tags: ['peers', 'feedback'], signals: ['A', 'B'], followUps: ['Why?'] });

  it('fills every field from the question and saves with PUT', async () => {
    const { calls } = stubApi((call) => (call.method === 'PUT' ? { body: { ...existing, origin: 'library' } } : undefined), { questions: [existing] });
    const { user } = openEdit('peer');

    expect(await screen.findByRole('heading', { level: 1, name: 'Edit question' })).toBeInTheDocument();
    expect(await screen.findByLabelText('Title')).toHaveValue('Peer conflict');
    expect(screen.getByLabelText('Question text')).toHaveValue(existing.text);
    expect(screen.getByLabelText('Tags')).toHaveValue('peers, feedback');
    expect(screen.getByLabelText('Signals')).toHaveValue('A\nB');
    expect(screen.getByRole('checkbox', { name: 'Senior' })).toBeChecked();
    expect(within(screen.getByRole('group', { name: 'Tracks' })).getByRole('checkbox', { name: 'EM' })).not.toBeChecked();
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/question-bank/questions/peer');

    await user.type(screen.getByLabelText('Follow-ups'), '{Enter}What next?');
    await user.click(screen.getByRole('button', { name: 'Save question' }));

    await screen.findByText('Detail screen');
    expect(written(calls)).toEqual([expect.objectContaining({ method: 'PUT', url: '/api/questions/peer', body: expect.objectContaining({ followUps: ['Why?', 'What next?'], difficulty: 'easy', levels: ['senior'] }) })]);
  });

  it('says when the question to edit does not exist', async () => {
    stubApi();
    openEdit('gone');

    expect(await screen.findByText('No question with id "gone".')).toBeInTheDocument();
  });
});

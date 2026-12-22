import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuestionBankScreen } from './QuestionBankScreen.tsx';
import { type Call, collections, renderAt, stubApi } from './testing.tsx';

const open = (query = '?tab=collections') => renderAt(`/question-bank${query}`, '/question-bank', <QuestionBankScreen />);
const rows = () => within(screen.getByRole('table', { name: 'Questions' })).getAllByRole('row').slice(1);
const writes = (calls: Call[]) => calls.filter((c) => c.method !== 'GET');
const panel = () => screen.getByRole('tabpanel', { name: 'Collections' });

describe('collections (US5, US6)', () => {
  it('shows a card per collection with its count and kind, plus a new collection form', async () => {
    stubApi();
    open();

    const cards = await within(await screen.findByRole('tabpanel', { name: 'Collections' })).findAllByRole('button', { pressed: false });
    expect(cards.map((c) => c.textContent)).toEqual([
      'Northwind loop1 question · hand-picked',
      'Imported list1 question · imported',
      'Never practiced3 questions · smart',
    ]);
    expect(within(panel()).getByRole('textbox', { name: 'Collection name' })).toBeInTheDocument();
  });

  it('opens a collection with its breadcrumb', async () => {
    stubApi();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: /^Never practiced/ }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Collections › Never practiced' })).toBeInTheDocument();
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(screen.queryByRole('button', { name: 'Rename collection' })).not.toBeInTheDocument();
  });

  it('creates a collection, announces it and opens it', async () => {
    const created = { id: 'onsite', name: 'Onsite', kind: 'hand', questionCount: 0, editable: true, deletable: true, origin: 'library', path: 'collections/onsite.yaml' };
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: created } : undefined));
    const { user } = open();

    await user.type(await screen.findByRole('textbox', { name: 'Collection name' }), 'Onsite');
    await user.click(screen.getByRole('button', { name: 'Create collection' }));

    expect(await screen.findByText(/Created the collection "Onsite"/)).toBeInTheDocument();
    expect(writes(calls)).toEqual([{ method: 'POST', url: '/api/collections', body: { name: 'Onsite' } }]);
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/question-bank?tab=collections&collection=onsite'));
  });

  it('shows a name problem next to the new collection field', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 422, body: { error: { code: 'validation_failed', message: 'Fix it.', fields: [{ field: 'name', message: 'Give the collection a name.' }] } } } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Create collection' }));

    expect(await screen.findByText('Give the collection a name.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Collection name' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('adds selected questions to a hand-made collection', async () => {
    const { calls } = stubApi((call) => (call.method === 'PATCH' ? { body: { ...collections[0], questionCount: 3 } } : undefined));
    const { user } = open('');
    await waitFor(() => expect(rows()).toHaveLength(3));

    await user.click(screen.getByRole('checkbox', { name: 'Select Peer conflict' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Disagreeing with your manager' }));
    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(within(screen.getByRole('combobox', { name: 'Collection' })).getAllByRole('option').map((o) => o.textContent)).toEqual(['Northwind loop']);
    await user.click(screen.getByRole('button', { name: 'Add to collection' }));

    expect(await screen.findByText('Added 2 questions to "Northwind loop".')).toBeInTheDocument();
    expect(writes(calls)).toEqual([{ method: 'PATCH', url: '/api/collections/loop', body: { add: ['peer', 'manager'] } }]);
    expect(screen.getByRole('checkbox', { name: 'Select Peer conflict' })).not.toBeChecked();
  });

  it('removes selected questions from the open hand-made collection', async () => {
    const { calls } = stubApi((call) => (call.method === 'PATCH' ? { body: { ...collections[0], questionCount: 0 } } : undefined));
    const { user } = open('?tab=collections&collection=loop');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(screen.getByRole('checkbox', { name: 'Select Managing an underperformer' }));
    await user.click(screen.getByRole('button', { name: 'Remove from collection' }));

    expect(await screen.findByText('Removed 1 question from "Northwind loop".')).toBeInTheDocument();
    expect(writes(calls)).toEqual([{ method: 'PATCH', url: '/api/collections/loop', body: { remove: ['under'] } }]);
  });

  it('renames the open hand-made collection', async () => {
    const { calls } = stubApi((call) => (call.method === 'PATCH' ? { body: { ...collections[0], name: 'Onsite loop' } } : undefined));
    const { user } = open('?tab=collections&collection=loop');

    await user.click(await screen.findByRole('button', { name: 'Rename collection' }));
    const field = screen.getByRole('textbox', { name: 'New name' });
    await user.clear(field);
    await user.type(field, 'Onsite loop');
    await user.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Renamed the collection to "Onsite loop".')).toBeInTheDocument();
    expect(writes(calls)).toEqual([{ method: 'PATCH', url: '/api/collections/loop', body: { name: 'Onsite loop' } }]);
  });

  it('deletes the open hand-made collection after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { calls } = stubApi((call) => (call.method === 'DELETE' ? { body: { id: 'loop' } } : undefined));
    const { user } = open('?tab=collections&collection=loop');

    await user.click(await screen.findByRole('button', { name: 'Delete collection' }));

    expect(await screen.findByText('Deleted the collection "Northwind loop".')).toBeInTheDocument();
    expect(writes(calls)).toEqual([{ method: 'DELETE', url: '/api/collections/loop', body: undefined }]);
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/question-bank?tab=collections'));
  });

  it('offers no collection changes for read-only collections', async () => {
    stubApi();
    const { user } = open('?tab=collections&collection=imported');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(screen.getByRole('checkbox', { name: 'Select Peer conflict' }));

    expect(screen.queryByRole('button', { name: /Rename collection|Delete collection|Remove from collection/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to collection' })).toBeInTheDocument();
  });

  it('reports a failed change', async () => {
    stubApi((call) => (call.method === 'PATCH' ? { status: 409, body: { error: { code: 'read_only', message: 'Only hand-made collections can be changed.' } } } : undefined));
    const { user } = open('');
    await waitFor(() => expect(rows()).toHaveLength(3));

    await user.click(screen.getByRole('checkbox', { name: 'Select Peer conflict' }));
    await user.click(screen.getByRole('button', { name: 'Add to collection' }));

    expect(await screen.findByText('Only hand-made collections can be changed.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Peer conflict' })).toBeChecked();
  });
});

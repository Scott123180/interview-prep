import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { QuestionBankScreen } from './QuestionBankScreen.tsx';
import { QuestionDetailScreen } from './QuestionDetailScreen.tsx';
import { question, renderAt, stubApi } from './testing.tsx';

const ROUTE = '/question-bank/questions/:id';
const open = (id: string) => renderAt(`/question-bank/questions/${id}`, ROUTE, <QuestionDetailScreen />, <Route path="/question-bank" element={<QuestionBankScreen />} />);

const full = question({
  id: 'under',
  title: 'Managing an underperformer',
  text: 'Tell me about an engineer who was underperforming.',
  category: 'people-management',
  subcategory: 'performance',
  tracks: ['em'],
  levels: ['em', 'senior_em'],
  difficulty: 'medium',
  tags: ['feedback', 'coaching'],
  signals: ['Diagnosed the cause before acting'],
  followUps: ['What if the plan had not worked?'],
  path: 'questions/people-management/performance/under.md',
});

describe('QuestionDetailScreen (US1)', () => {
  it('shows everything about the question', async () => {
    stubApi(undefined, { questions: [full] });
    open('under');

    expect(await screen.findByRole('heading', { level: 1, name: 'Managing an underperformer' })).toBeInTheDocument();
    expect(screen.getByText('Tell me about an engineer who was underperforming.')).toBeInTheDocument();
    const facts = screen.getByRole('list', { name: 'About this question' });
    for (const text of ['People management › Performance', 'EM track', 'EM · Senior EM', 'medium', 'feedback', 'coaching', 'built-in']) {
      expect(within(facts).getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText('questions/people-management/performance/under.md')).toBeInTheDocument();
    expect(screen.getByText(/Built-in question/)).toBeInTheDocument();
    const signals = screen.getByRole('region', { name: 'What interviewers look for' });
    expect(within(signals).getByText('Diagnosed the cause before acting')).toBeInTheDocument();
    const followUps = screen.getByRole('region', { name: 'Likely follow-ups' });
    expect(within(followUps).getByText('What if the plan had not worked?')).toBeInTheDocument();
  });

  it('shows why the question is asked, its pitfalls and its references (032)', async () => {
    const researched = question({
      id: 'growth',
      title: 'Feedback that changed you',
      whyAsked: 'Interviewers want to see whether you act on criticism.',
      pitfalls: ['Picks praise disguised as criticism'],
      references: [
        { title: 'Thanks for the Feedback', author: 'Douglas Stone and Sheila Heen', publisher: 'Viking', year: 2014 },
        { title: 'Interviewing at senior levels', author: 'Lara Hogan', url: 'https://larahogan.me/blog/interviewing-at-senior-levels/', accessed: '2026-12-31' },
      ],
    });
    stubApi(undefined, { questions: [researched] });
    open('growth');

    const why = await screen.findByRole('region', { name: 'Why interviewers ask this' });
    expect(within(why).getByText('Interviewers want to see whether you act on criticism.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Common pitfalls' })).getByText('Picks praise disguised as criticism')).toBeInTheDocument();
    const references = screen.getByRole('region', { name: 'References' });
    expect(within(references).getByText(/Thanks for the Feedback/)).toBeInTheDocument();
    expect(within(references).getByText(/Douglas Stone and Sheila Heen · Viking, 2014/)).toBeInTheDocument();
    const link = within(references).getByRole('link', { name: 'Interviewing at senior levels' });
    expect(link).toHaveAttribute('href', 'https://larahogan.me/blog/interviewing-at-senior-levels/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(within(references).getByText(/Lara Hogan · read 2026-12-31/)).toBeInTheDocument();
  });

  it('leaves out why, pitfalls and references when the question has none (032)', async () => {
    stubApi(undefined, { questions: [question()] });
    open('peer');

    await screen.findByRole('heading', { level: 1, name: 'Peer conflict' });
    expect(screen.queryByRole('region', { name: 'Why interviewers ask this' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Common pitfalls' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'References' })).not.toBeInTheDocument();
  });

  it('marks a reported research question unverified with its source (018)', async () => {
    stubApi(undefined, { questions: [question({ id: 'r1', title: 'Why Northwind?', source: 'research', origin: 'library', verified: false, sourceUrl: 'https://reports.example/q' })] });
    open('r1');
    await screen.findByRole('heading', { level: 1, name: 'Why Northwind?' });
    expect(within(screen.getByRole('list', { name: 'About this question' })).getByText('Unverified')).toBeInTheDocument();
    expect(screen.getByText(/Reported by candidates, not verified\./)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'https://reports.example/q' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('shows empty states for missing signals and follow-ups, and any level', async () => {
    stubApi(undefined, { questions: [question()] });
    open('peer');

    await screen.findByRole('heading', { level: 1, name: 'Peer conflict' });
    expect(within(screen.getByRole('region', { name: 'What interviewers look for' })).getByText(/None yet/)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Likely follow-ups' })).getByText(/None yet/)).toBeInTheDocument();
    expect(screen.getByText('Any level')).toBeInTheDocument();
  });

  it('links Practice this question to Practice prefilled, lists the stories that fit, attempts, and Edit', async () => {
    stubApi(undefined, { questions: [full], fits: [{ slug: 'on-call', title: 'On-call turnaround', fit: 'strong', lastRehearsed: null }, { slug: 'm', title: 'Migration', fit: 'partial', lastRehearsed: '2026-12-01' }] });
    open('under');

    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('link', { name: 'Practice this question' })).toHaveAttribute('href', '/practice?question=under');
    expect(screen.getByRole('link', { name: 'Prep with coach' })).toHaveAttribute('href', '/coach?mode=prep&question=under');
    expect(screen.queryByText('Coming in M2')).toBeNull();
    expect(await within(screen.getByRole('region', { name: 'Your attempts' })).findByText(/Not practiced yet/)).toBeInTheDocument();
    const fits = screen.getByRole('region', { name: 'Stories that fit' });
    expect(await within(fits).findByRole('link', { name: 'On-call turnaround' })).toHaveAttribute('href', '/story-bank/on-call');
    expect(within(fits).getByText('strong fit')).toBeInTheDocument();
    expect(within(fits).getByText('partial')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/question-bank/questions/under/edit');
    expect(screen.queryByRole('button', { name: /Delete|Revert/ })).not.toBeInTheDocument();
  });

  it('links Practice this question for a system design question (020)', async () => {
    stubApi(undefined, { questions: [question({ id: 'shortener', category: 'system-design', subcategory: 'storage' })] });
    open('shortener');

    expect(await screen.findByRole('link', { name: 'Practice this question' })).toHaveAttribute('href', '/practice?question=shortener');
  });

  it('keeps Practice this question unavailable for a coding problem without tests (021)', async () => {
    stubApi(undefined, { questions: [question({ id: 'graph', category: 'coding', subcategory: 'graphs' })] });
    open('graph');

    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('button', { name: 'Practice this question' })).toBeDisabled();
    expect(screen.getByText('This problem has no tests yet.')).toBeInTheDocument();
  });

  it('offers a mock interview and Solve on your own for a coding problem with tests (021, 036)', async () => {
    const coding = { function: 'f', signature: null, languages: { python: { signature: 'def f()', starter: 'def f():\n    pass\n' }, typescript: { signature: 'function f()', starter: 'export function f() {}\n' } }, examples: [], constraints: [], hintCount: 3, hiddenCount: 2 };
    stubApi(undefined, { questions: [question({ id: 'graph', category: 'coding', subcategory: 'graphs', coding })] });
    open('graph');

    expect(await screen.findByRole('link', { name: 'Practice in a mock interview' })).toHaveAttribute('href', '/practice?question=graph');
    expect(screen.getByRole('link', { name: 'Solve on your own' })).toHaveAttribute('href', '/solo/graph');
  });

  it('says when no question has the id', async () => {
    stubApi();
    open('gone');

    expect(await screen.findByText('No question with id "gone".')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the question bank' })).toHaveAttribute('href', '/question-bank');
  });

  it('announces the status the previous screen left', async () => {
    stubApi(undefined, { questions: [full] });
    renderAt({ pathname: '/question-bank/questions/under', state: { status: 'Saved.' } }, ROUTE, <QuestionDetailScreen />);

    expect(await screen.findByText('Saved.')).toHaveAttribute('role', 'status');
  });
});

describe('QuestionDetailScreen: delete (US7)', () => {
  const mine = question({ id: 'mine', title: 'My question', source: 'mine', origin: 'library' });
  const copy = question({ id: 'peer', origin: 'library', source: 'built-in' });

  it('deletes a library question after confirmation and returns to the bank', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { calls } = stubApi((call) => (call.method === 'DELETE' ? { body: { id: 'mine', restored: null } } : undefined), { questions: [mine] });
    const { user } = open('mine');

    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/questions/mine')).toBe(true);
    expect(await screen.findByText('Deleted "My question".')).toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/question-bank');
  });

  it('keeps the question when the confirmation is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { calls } = stubApi(undefined, { questions: [mine] });
    const { user } = open('mine');

    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('offers Revert to built-in for a copy of a built-in question', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    stubApi((call) => (call.method === 'DELETE' ? { body: { id: 'peer', restored: 'built-in' } } : undefined), { questions: [copy] });
    const { user } = open('peer');

    expect(await screen.findByText(/Your copy of a built-in question/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Revert to built-in' }));

    expect(await screen.findByText('Reverted "Peer conflict" to the built-in version.')).toBeInTheDocument();
  });

  it('reports a failed delete', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    stubApi((call) => (call.method === 'DELETE' ? { status: 422, body: { error: { code: 'not_writable', message: 'Cannot write.' } } } : undefined), { questions: [mine] });
    const { user } = open('mine');

    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Cannot write.')).toBeInTheDocument();
  });
});

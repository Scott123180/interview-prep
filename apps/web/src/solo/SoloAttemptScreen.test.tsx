import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EditorProps } from '../coding/editorProps.ts';
import { passingRun } from '../practice/fixtures.ts';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { attemptView } from './fixtures.ts';
import { SoloAttemptScreen } from './SoloAttemptScreen.tsx';

vi.mock('../coding/LazyEditor.tsx', () => ({
  LazyEditor: ({ value, label }: EditorProps) => <textarea aria-label={label} value={value} readOnly />,
}));

afterEach(() => vi.unstubAllGlobals());

describe('a solo attempt in History (036)', () => {
  it('shows the result, the code read-only, the results, the help used and the review, with delete and no editing', async () => {
    const submit = { ...passingRun, mode: 'submit' as const, hidden: { passed: 7, total: 7 } };
    const attempt = attemptView({
      status: 'completed', result: 'solved-with-help', submits: 1, lastSubmit: submit, referenceAtMs: 600_000, approachAtMs: 120_000,
      solved: { atMs: 845_000, language: 'python', firstSubmit: false, passed: 1, total: 1, hiddenPassed: 7, hiddenTotal: 7 },
      hints: [{ rung: 1, atMs: 90_000, text: 'Use a map.', source: 'prepared' }],
      review: { summary: 'Correct.', verdict: 'correct', complexity: { time: 'O(n)', space: 'O(n)', matches: true, note: '' }, comments: [], at: '2026-12-31T09:20:00.000Z', ai: { provider: 'claude', model: 'm', effort: 'high' } },
    });
    stubFetch((call) => (call.url === `/api/solo/attempts/${attempt.id}` ? { body: attempt } : undefined));
    renderRoute(`/history/solo/${attempt.id}`, '/history/solo/:id', <SoloAttemptScreen />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Solo coding — Find two payments that add up to a refund' })).toBeInTheDocument();
    expect(screen.getByText(/^Solved with help · examples 1 of 1 · hidden tests 7 of 7/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Final code, Python' })).toHaveAttribute('readonly');
    const help = screen.getByRole('region', { name: 'Hints and help' });
    expect(help).toHaveTextContent('Use a map.');
    expect(help).toHaveTextContent('Show approach at 2:00.');
    expect(help).toHaveTextContent('Reference solution seen at 10:00.');
    expect(screen.getByRole('region', { name: 'Review' })).toHaveTextContent('Correct. Correct.');
    expect(screen.queryByRole('button', { name: 'Review my solution' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete session' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Solve this problem' })).toHaveAttribute('href', '/solo/coding-two-payments');
  });
});

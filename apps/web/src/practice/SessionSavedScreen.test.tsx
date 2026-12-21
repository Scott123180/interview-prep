import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionView } from './fixtures.ts';
import { SessionSavedScreen } from './SessionSavedScreen.tsx';
import { renderAt, stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const ended = sessionView({
  status: 'ended-early',
  phase: 'done',
  questionNumber: 2,
  elapsedMs: 754_000,
  endedAt: '2026-12-21T09:43:00.000Z',
  questions: [{ id: 'a', title: 'Disagreement' }, { id: 'b', title: 'Failure' }],
});

describe('Session saved screen', () => {
  it('shows what was practiced, the file and the report placeholder', async () => {
    stubApi((call) => (call.url === '/api/sessions/s-1' ? { body: ended } : undefined));
    renderAt('/feedback/s-1', '/feedback/:id', <SessionSavedScreen />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Session saved' })).toBeInTheDocument();
    for (const text of ['Behavioral', 'Hiring manager', 'Senior EM', '2 questions', '12 min 34 s', 'Ended early', 'Disagreement', 'Failure']) {
      expect(screen.getAllByText(new RegExp(text)).length, text).toBeGreaterThan(0);
    }
    expect(screen.getByText('/lib/sessions/s-1/session.md')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Feedback report' })).toBeInTheDocument();
    expect(screen.getByText(/Grading against the rubric arrives in the next feature/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Practice' })).toHaveAttribute('href', '/practice');
  });

  it('practices again with the same setup', async () => {
    stubApi((call) => (call.url === '/api/sessions/s-1' ? { body: ended } : undefined));
    const { user } = renderAt('/feedback/s-1', '/feedback/:id', <SessionSavedScreen />);

    await user.click(await screen.findByRole('link', { name: 'Practice again' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/practice');
  });

  it('says when the session cannot be found', async () => {
    stubApi();
    renderAt('/feedback/s-x', '/feedback/:id', <SessionSavedScreen />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Session not found' })).toBeInTheDocument();
  });
});

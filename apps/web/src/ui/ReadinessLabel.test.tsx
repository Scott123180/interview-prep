import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ReadinessLabel, readinessNumber } from './ReadinessLabel.tsx';

describe('ReadinessLabel', () => {
  it('shows the label, with the number on hover and on press', async () => {
    const user = userEvent.setup();
    render(<ReadinessLabel readiness={{ label: 'almost', mean: 3.2, target: 3.5, sessions: 2 }} />);
    const button = screen.getByRole('button', { name: 'Almost there' });
    expect(button).toHaveAttribute('title', '3.2 of 5 (target 3.5) from 2 graded sessions');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('3.2 of 5 (target 3.5) from 2 graded sessions')).toBeInTheDocument();
    await user.click(button);
    expect(screen.queryByText('3.2 of 5 (target 3.5) from 2 graded sessions')).toBeNull();
  });

  it('explains a target not measured yet', () => {
    expect(readinessNumber({ label: 'not-measured', mean: null, target: 3, sessions: 0 })).toBe('No graded sessions yet (target 3)');
    expect(readinessNumber({ label: 'on-track', mean: 4, target: 3, sessions: 1 })).toBe('4 of 5 (target 3) from 1 graded session');
  });

  it('adds the trend against the graded sessions before the latest three', () => {
    const row = { label: 'almost' as const, mean: 3.4, target: 3.5, sessions: 3 };
    expect(readinessNumber({ ...row, previous: 2.9, trend: 'up' })).toBe('3.4 of 5 (target 3.5) from 3 graded sessions, up from 2.9');
    expect(readinessNumber({ ...row, previous: 3.6, trend: 'down' })).toBe('3.4 of 5 (target 3.5) from 3 graded sessions, down from 3.6');
    expect(readinessNumber({ ...row, previous: 3.3, trend: 'steady' })).toBe('3.4 of 5 (target 3.5) from 3 graded sessions, steady');
    expect(readinessNumber({ ...row, previous: null, trend: null })).toBe('3.4 of 5 (target 3.5) from 3 graded sessions');
  });
});

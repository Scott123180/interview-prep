import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { brief } from './fixtures.ts';
import { HintNote } from './HintNote.tsx';

describe('HintNote', () => {
  it('shows the hint with its citations and dismisses it', async () => {
    const onDismiss = vi.fn();
    const b = brief();
    render(<HintNote label="Level hint from research" hint={b.suggestions.level!} sources={b.sources} onDismiss={onDismiss} />);
    const note = screen.getByRole('complementary', { name: 'Level hint from research' });
    expect(note).toHaveTextContent('From research: Senior EMs lead two or three teams.');
    expect(screen.getByRole('link', { name: 'Source 3: Interview reports' })).toHaveAttribute('target', '_blank');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

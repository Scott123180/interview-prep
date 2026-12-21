import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Tabs } from './Tabs.tsx';

const TABS = [
  { id: 'cat', label: 'Categories' },
  { id: 'col', label: 'Collections' },
  { id: 'third', label: 'Third' },
];

function Harness() {
  const [selected, setSelected] = useState('cat');
  return <Tabs label="Browse" idPrefix="t" tabs={TABS} selected={selected} onSelect={setSelected} />;
}

describe('Tabs', () => {
  it('renders a labelled tablist with the selected tab in the tab order', () => {
    render(<Harness />);

    expect(screen.getByRole('tablist', { name: 'Browse' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Categories' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Categories' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveAttribute('aria-controls', 't-panel-col');
  });

  it('selects a tab on click', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('tab', { name: 'Collections' }));

    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveAttribute('aria-selected', 'true');
  });

  it('moves with the arrow, Home and End keys, wrapping around', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('tab', { name: 'Categories' }).focus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Collections' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Third' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Categories' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Third' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Categories' })).toHaveFocus();
  });
});

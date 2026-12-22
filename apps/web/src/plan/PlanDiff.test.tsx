import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { preview, TRIM } from './fixtures.ts';
import { PlanDiff } from './PlanDiff.tsx';

describe('PlanDiff', () => {
  it('lists each change with its mark, layer and reason', () => {
    render(<PlanDiff preview={TRIM} />);
    const region = screen.getByRole('region', { name: 'What Trim to essentials changes' });
    expect(within(region).getByRole('heading', { name: 'What “trim to essentials” changes' })).toBeInTheDocument();
    const rows = within(within(region).getByRole('list', { name: 'Changes' })).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows).toEqual([
      '−Dropped: Read the blogKestrel Healthresearch can wait',
      "=Kept: Pitch runKestrel Healthmust-do for Kestrel Health's Screen (Dec 31)",
      '→Moved: Estimates drill moves from week 2 to week 3Foundationno room in week 2',
    ]);
  });

  it('shows hours per week before and after, and flags a target left without practice', () => {
    render(<PlanDiff preview={{ ...TRIM, warnings: ['Week 3: Over by 30 min.'] }} />);
    expect(screen.getByRole('row', { name: 'Week 2 5.5 h of 5 h 4.5 h of 5 h' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Readiness targets' })).getByRole('listitem')).toHaveTextContent('Kestrel Health · Screen · Behavioral: 1 h → 0 h of practiceNo practice left');
    expect(screen.getByText('Week 3: Over by 30 min.')).toBeInTheDocument();
  });

  it('says so when no item changes, and lists unchanged targets too', () => {
    const target = { layerName: 'Foundation', round: null, categoryName: 'Behavioral', label: 'almost' as const, minutesBefore: 90, minutesAfter: 90 };
    render(<PlanDiff preview={preview('add-time', { readiness: [target], weeks: [{ number: 2, plannedBefore: 300, plannedAfter: 300, availableBefore: 300, availableAfter: 360 }] })} />);
    expect(screen.getByText('No items are dropped, moved or added.')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Readiness targets' })).getByRole('listitem')).toHaveTextContent('Foundation · Behavioral: 1.5 h → 1.5 h of practice');
    expect(screen.getByRole('row', { name: 'Week 2 5 h of 5 h 5 h of 6 h' })).toBeInTheDocument();
  });

  it('says when the plan has no readiness targets', () => {
    render(<PlanDiff preview={preview('pause')} />);
    expect(screen.getByText('Your plan has no readiness targets.')).toBeInTheDocument();
  });

  it('takes a coach preview (no option) and its own title (015)', () => {
    const { option: _o, input: _i, ...view } = TRIM;
    render(<PlanDiff preview={view} title="What this change does" />);
    const region = screen.getByRole('region', { name: 'What this change does' });
    expect(within(region).getByRole('heading', { name: 'What this change does' })).toBeInTheDocument();
  });
});

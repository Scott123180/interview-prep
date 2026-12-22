import { ON_TRACK_SCHEDULE } from '@interview-prep/shared';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { BEHIND } from './fixtures.ts';
import { ScheduleBanner, ScheduleCard } from './ScheduleCard.tsx';

const inRouter = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

describe('ScheduleCard', () => {
  it('shows the state, its reasons and a Re-plan link when behind', () => {
    inRouter(<ScheduleCard schedule={BEHIND} />);
    const card = screen.getByRole('region', { name: 'Schedule' });
    expect(card).toHaveTextContent('Behind');
    expect(within(card).getAllByRole('listitem').map((li) => li.textContent)).toEqual(BEHIND.reasons);
    expect(within(card).getByRole('link', { name: 'Re-plan' })).toHaveAttribute('href', '/plan/catch-up');
  });

  it('offers the options quietly when on track', () => {
    inRouter(<ScheduleCard schedule={ON_TRACK_SCHEDULE} />);
    expect(screen.getByRole('region', { name: 'Schedule' })).toHaveTextContent('On track');
    expect(screen.getByRole('link', { name: 'Re-plan options' })).toHaveAttribute('href', '/plan/catch-up');
  });
});

describe('ScheduleBanner', () => {
  it('renders nothing unless behind or at risk', () => {
    const { container } = inRouter(<ScheduleBanner schedule={{ ...BEHIND, state: 'slightly-behind' }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('names the round when at risk', () => {
    inRouter(<ScheduleBanner schedule={{ ...BEHIND, state: 'at-risk', headline: "Kestrel Health's Recruiter screen is tomorrow with 1 item open (30 min)." }} />);
    expect(screen.getByRole('complementary', { name: 'Behind schedule' })).toHaveTextContent("Kestrel Health's Recruiter screen is tomorrow with 1 item open (30 min).");
  });
});

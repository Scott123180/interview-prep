import type { NegotiationStep, OfferView, StepAction } from '@interview-prep/shared';
import { Link } from 'react-router';

const ACTION_LABELS: Readonly<Record<StepAction, string>> = { draft: 'Draft email', roleplay: 'Role-play the call', team: 'Open' };

/** The coach in Offers and negotiation mode about one offer, opened from a step (FR-011). */
export const stepLink = (s: Pick<NegotiationStep, 'role' | 'action'>) => `/coach?${new URLSearchParams({ mode: 'offers', offer: s.role, from: s.action }).toString()}`;

/** "Negotiation coach" (FR-009, wireframe note 4): deadline-ordered next steps. */
export function NegotiationCard({ steps, offers }: { steps: readonly NegotiationStep[]; offers: readonly OfferView[] }) {
  const company = (role: string) => offers.find((v) => v.offer.slug === role)?.role.company ?? role;
  return (
    <section className="card" aria-labelledby="offers-steps">
      <h2 id="offers-steps">Negotiation coach</h2>
      {steps.length === 0 ? <p className="hint">Add offers to get next steps.</p> : (
        <ul className="offer-steps">
          {steps.map((s) => (
            <li key={`${s.role}-${s.kind}`}>
              <span>{s.text}</span>
              <Link className="button" to={stepLink(s)} aria-label={`${ACTION_LABELS[s.action]}: ${company(s.role)}`}>{ACTION_LABELS[s.action]}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

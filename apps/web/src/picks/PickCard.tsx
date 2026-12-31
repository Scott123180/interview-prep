import type { PicksView } from '@interview-prep/shared';
import { Link } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { countsText, forText, practicePath } from './format.ts';
import { Reasons, WordingNote } from './PickParts.tsx';

export interface PickCardProps {
  view: PicksView;
  busy: boolean;
  actionError: RequestError | null;
  onNotToday: (key: string) => void;
  onRetry: () => void;
}

function NoPick({ view }: { view: PicksView }) {
  if (!view.hasPlan) {
    return (
      <>
        <p>No plan yet. Your coach picks what to practice once you have one.</p>
        <Link to="/plan/start" className="button button-primary">Get started</Link>
      </>
    );
  }
  return (
    <>
      <p>{view.setAside > 0 ? 'No more picks today.' : 'Nothing left to practice from your plan this week.'}</p>
      <Link to="/practice?tab=all">See all options</Link>
    </>
  );
}

/** Today's coach's pick card (contracts/ui.md): one pick, its reasons, Start and Not today. */
export function PickCard({ view, busy, actionError, onNotToday, onRetry }: PickCardProps) {
  const pick = view.pick;
  const counts = pick ? countsText(pick.counts) : null;
  return (
    <section className="card pick-card" aria-label="Coach&apos;s pick">
      <p className="pick-label">Coach&apos;s pick</p>
      {!pick ? <NoPick view={view} /> : (
        <>
          <p className="tag-list">
            <span className="tag">{forText(pick)}</span>
            {counts && <span className="tag tag-muted">{counts}</span>}
            {pick.fromPlan && <span className="badge">From your plan</span>}
          </p>
          <h2>{pick.title}</h2>
          <p className="hint">{pick.facts}</p>
          <Reasons pick={pick} />
          <div className="actions">
            <Link to={practicePath(pick)} className="button button-primary" aria-label={`Start: ${pick.title}`}>Start</Link>
            {pick.solo && <Link to={pick.solo} className="button" aria-label={`Solve on your own: ${pick.title}`}>Solve on your own</Link>}
            <button type="button" className="button" disabled={busy} aria-label={`Not today: ${pick.title}`} onClick={() => onNotToday(pick.key)}>Not today</button>
            <Link to="/practice?tab=all">See all options</Link>
          </div>
          <WordingNote view={view} busy={busy} onRetry={onRetry} />
        </>
      )}
      {actionError && <p role="alert" className="status status-error">{actionError.message}</p>}
    </section>
  );
}

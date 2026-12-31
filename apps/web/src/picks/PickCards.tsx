import type { PicksView, PickView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { forText, practicePath } from './format.ts';
import { Reasons, WordingNote } from './PickParts.tsx';

function Card({ pick, first }: { pick: PickView; first: boolean }) {
  return (
    <li className={first ? 'card pick-option pick-option-first' : 'card pick-option'}>
      <p className="tag-list">
        {first && <span className="badge">Recommended</span>}
        {pick.fromPlan && <span className="tag">From your plan</span>}
        <span className="tag tag-muted">{forText(pick)}</span>
      </p>
      <h3>{pick.title}</h3>
      <p className="hint">{pick.facts}</p>
      <Reasons pick={pick} why />
      <div className="actions">
        <Link to={practicePath(pick)} className={first ? 'button button-primary' : 'button'} aria-label={`Start: ${pick.title}`}>Start</Link>
        {pick.solo && <Link to={pick.solo} className="button-ghost" aria-label={`Solve on your own: ${pick.title}`}>Solve on your own</Link>}
      </div>
    </li>
  );
}

/** Practice's Coach's pick tab (wireframe `setup` notes 1-3): up to three cards and See all options. */
export function PickCards({ view, busy, onRetry, onSeeAll }: { view: PicksView; busy: boolean; onRetry: () => void; onSeeAll: (top: PickView | null) => void }) {
  if (!view.library) return <p>Choose a library folder in Settings to keep your plan. <Link to="/settings">Open Settings</Link></p>;
  if (!view.hasPlan) return <p>Your coach picks once you have a prep plan. <Link to="/plan/start">Get started</Link></p>;
  const picks = [view.pick, ...view.alternates].filter((p): p is PickView => p !== null);
  return (
    <div className="pick-tab">
      {picks.length === 0 ? <p>{view.setAside > 0 ? 'No more picks today.' : 'Nothing left to practice from your plan this week.'}</p> : (
        <ul className="pick-options" aria-label="Recommendations">
          {picks.map((p, i) => <Card key={p.key} pick={p} first={i === 0} />)}
        </ul>
      )}
      <WordingNote view={view} busy={busy} onRetry={onRetry} />
      <p className="hint">Not what you want? <button type="button" className="button button-small" onClick={() => onSeeAll(view.pick)}>See all options</button></p>
    </div>
  );
}

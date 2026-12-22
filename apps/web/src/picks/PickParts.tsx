import type { PicksView, PickView } from '@interview-prep/shared';
import { aiText, FAILED_TEXT, PENDING_TEXT } from './format.ts';

/** The pick's reasons as a list. */
export function Reasons({ pick, why = false }: { pick: PickView; why?: boolean }) {
  return (
    <ul className="pick-reasons">
      {pick.reasons.map((r) => <li key={r}>{why ? <><strong>Why:</strong> {r}</> : r}</li>)}
    </ul>
  );
}

/** "Writing" status, the failure note with Try again, or which coach AI worded the reasons (FR-010, FR-014). */
export function WordingNote({ view, busy, onRetry }: { view: PicksView; busy: boolean; onRetry: () => void }) {
  if (view.wording === 'pending') return <p role="status" className="hint">{PENDING_TEXT}</p>;
  if (view.wording === 'template' && view.failure !== null) {
    return (
      <div className="hint">
        <p>{FAILED_TEXT}</p>
        <p>{view.failure}</p>
        <button type="button" className="button button-small" disabled={busy} onClick={onRetry}>Try again</button>
      </div>
    );
  }
  return view.wording === 'coach' ? <p className="hint">{`Reasons by the coach (${aiText(view.coach)}) from these facts only.`}</p> : null;
}

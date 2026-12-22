import type { ChangeEntry, FileIssue } from '@interview-prep/shared';
import { dayOf, sourceLabel } from './format.ts';

/** What changed: plan and inbox changes, newest first, each with Undo (FR-024–FR-027, D-172). */
export function ChangesCard({ changes, issues, busy, status, onUndo }: { changes: readonly ChangeEntry[]; issues: readonly FileIssue[]; busy: boolean; status: string; onUndo: (change: ChangeEntry) => void }) {
  return (
    <section className="card" aria-labelledby="changes-title">
      <h2 id="changes-title">What changed</h2>
      {issues.length > 0 && <p className="notice-warning">{`Some change lines could not be read: ${issues.map((i) => `${i.file}: ${i.message}`).join('; ')}`}</p>}
      {changes.length === 0 ? <p className="hint">No changes yet.</p> : (
        <ul className="changes">
          {changes.map((c) => (
            <li key={c.key} className={c.undoneAt ? 'change-undone' : undefined}>
              <div className="change-head">
                <span>{`${dayOf(c.at)} · ${c.summary}`}</span>
                <span className="tag">{sourceLabel(c.source)}</span>
                {c.undoneAt ? <span className="hint">{`Undone ${dayOf(c.undoneAt)}`}</span> : (
                  <button type="button" className="button button-small" disabled={busy} onClick={() => onUndo(c)} aria-label={`Undo: ${c.summary}`}>Undo</button>
                )}
              </div>
              {c.reason && <p className="hint">{c.reason}</p>}
              {c.details.map((d) => <p key={d} className="hint">{d}</p>)}
            </li>
          ))}
        </ul>
      )}
      <p className="status" role="status">{status}</p>
    </section>
  );
}

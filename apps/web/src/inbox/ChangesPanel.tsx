import type { ChangeView } from '@interview-prep/shared';
import type { Act } from './actions.ts';
import { undoChange } from './api.ts';

const when = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Recent changes from the inbox's change log, each with Undo (FR-020, FR-021). */
export function ChangesPanel({ changes, busy, act }: { changes: ChangeView[]; busy: boolean; act: Act }) {
  return (
    <section className="inbox-section" aria-labelledby="inbox-changes">
      <h2 id="inbox-changes">Recent changes</h2>
      {changes.length === 0 ? <p className="hint">Changes you apply appear here, each with Undo.</p> : (
        <ul className="plain-list change-list">
          {changes.map((c) => (
            <li key={c.id} className="change-row">
              <span>{c.summary}</span>
              <span className="hint">{[c.roleName, c.itemTitle && `from “${c.itemTitle}”`, when(c.at)].filter(Boolean).join(' · ')}</span>
              {c.undoneAt ? <span className="suggestion-outcome">Undone</span>
                : <button type="button" className="button-ghost" disabled={busy} aria-label={`Undo ${c.summary}`} onClick={() => void act(() => undoChange(c.id), `Undid: ${c.summary}.`)}>Undo</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

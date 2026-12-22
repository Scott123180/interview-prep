import { COACH_MODE_LABELS, type ConversationSummary } from '@interview-prep/shared';
import { Link } from 'react-router';
import { dayOf } from './format.ts';

/** Saved conversations, newest first (FR-021 to FR-023). */
export function ConversationList({ conversations, current, onDelete }: { conversations: readonly ConversationSummary[]; current: string | undefined; onDelete: (c: ConversationSummary) => void }) {
  return (
    <section className="card" aria-labelledby="coach-list-title">
      <h2 id="coach-list-title">Conversations</h2>
      <Link to="/coach">New conversation</Link>
      {conversations.length === 0 ? <p className="hint">No conversations yet.</p> : (
        <ul className="coach-list">
          {conversations.map((c) => (
            <li key={c.id}>
              {c.issue ? (
                <span className="notice notice-warning">{c.issue.file}: {c.issue.field}: {c.issue.message}</span>
              ) : (
                <>
                  <Link to={`/coach/${c.id}`} aria-current={c.id === current ? 'page' : undefined}>{c.title}</Link>
                  <span className="hint"> {COACH_MODE_LABELS[c.mode]} · {dayOf(c.updated)}</span>
                </>
              )}
              <button type="button" className="button-ghost" aria-label={`Delete ${c.title}`} onClick={() => onDelete(c)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

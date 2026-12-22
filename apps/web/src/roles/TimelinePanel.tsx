import type { RoleDetail } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { addNote } from './api.ts';
import { eventDay, eventSentence, levelNameIn } from './format.ts';

/** The Timeline tab: events oldest first, and "Add a note" (FR-014). */
export function TimelinePanel({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (detail: RoleDetail) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const name = levelNameIn(detail.track);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    const result = await addNote(detail.role.slug, text.trim());
    if (!result.ok) return setError(result.error.message);
    setError('');
    setText('');
    onUpdate(result.data);
  }
  return (
    <section className="card" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Timeline</h2>
      {detail.timelineIssues.length > 0 && (
        <div className="notice-warning">
          <p>Some timeline lines could not be read:</p>
          <ul className="issue-list">{detail.timelineIssues.map((i) => <li key={i.field}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
        </div>
      )}
      {detail.timeline.length === 0 ? <p className="hint">No events yet.</p> : (
        <ol className="timeline">
          {detail.timeline.map((e, i) => (
            <li key={i}>
              <time dateTime={e.at}>{eventDay(e.at)}</time>
              <span>{eventSentence(e, name)}{e.kind === 'practiced' && <> · <Link to={`/history/${encodeURIComponent(e.session)}`}>session</Link></>}</span>
            </li>
          ))}
        </ol>
      )}
      <form className="timeline-note" onSubmit={(e) => void submit(e)}>
        <label htmlFor="role-note" className="visually-hidden">Add a note</label>
        <input id="role-note" className="input" placeholder="Add a note" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="button">Add note</button>
      </form>
      {error && <p role="alert" className="status status-error">{error}</p>}
    </section>
  );
}

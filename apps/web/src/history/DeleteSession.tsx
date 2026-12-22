import { useState } from 'react';
import { useNavigate } from 'react-router';
import { deleteSession } from './api.ts';
import { shortDay } from './format.ts';

/** Delete with an inline confirmation (D-106), then back to History with a status (FR-018). */
export function DeleteSession({ id, startedAt }: { id: string; startedAt: string }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    const result = await deleteSession(id);
    if (!result.ok) return setError(result.error.message);
    navigate('/history', { state: { status: `Deleted the session from ${shortDay(startedAt)}.` } });
  }
  return (
    <div className="actions">
      {!asking && <button type="button" className="button-ghost" onClick={() => setAsking(true)}>Delete session</button>}
      {asking && (
        <div className="confirm" role="group" aria-label="Confirm delete">
          <p>Delete this session? Its transcript, notes and report are removed from your library.</p>
          <button type="button" className="button button-danger" onClick={() => void remove()}>Delete session</button>
          <button type="button" className="button-ghost" onClick={() => setAsking(false)}>Cancel</button>
        </div>
      )}
      {error && <p role="alert" className="status status-error">{error}</p>}
    </div>
  );
}

import { needsItemRole, type InboxItem, type Suggestion } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Act } from './actions.ts';
import { applySuggestion, dismissSuggestion, restoreSuggestion, undoChange } from './api.ts';
import { suggestionSentence } from './format.ts';
import { SuggestionEdit } from './SuggestionEdit.tsx';

interface Props {
  item: InboxItem;
  suggestion: Suggestion;
  busy: boolean;
  act: Act;
  primary: boolean;
}

const fieldErrors = (fields: { field: string; message: string }[] | undefined) =>
  Object.fromEntries((fields ?? []).map((f) => [f.field.replace(/^edit\./, ''), f.message]));

/** One suggestion with its quote: Apply, Edit, Dismiss; or its outcome with Undo / Restore (FR-016–FR-022). */
export function SuggestionRow({ item, suggestion: s, busy, act, primary }: Props) {
  const [editing, setEditing] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const sentence = suggestionSentence(s);
  const needsRole = needsItemRole(s.kind) && item.role === null;
  async function apply(edit?: Record<string, unknown>) {
    const error = await act(() => applySuggestion(item.id, s.id, edit), s.kind === 'new-role' ? `Created role: ${sentence.replace(/^New role: /, '')}.` : `Applied: ${sentence}.`);
    setServerErrors(error?.code === 'validation_failed' ? fieldErrors(error.fields) : {});
    if (!error) setEditing(false);
  }
  const reviewLink = `/question-bank/import?${new URLSearchParams({ inbox: item.id, suggestion: s.id }).toString()}`;
  const count = s.kind === 'questions' ? s.questions.length : 0;
  return (
    <li className={`suggestion suggestion-${s.state}`}>
      <p className="suggestion-sentence">{sentence}</p>
      <blockquote className="suggestion-quote">{s.quote}</blockquote>
      {s.state === 'pending' && !editing && (
        <>
          {needsRole && <p className="hint">Create the role or pick one first.</p>}
          <div className="actions">
            {s.kind === 'questions'
              ? <Link className="button" to={reviewLink}>{`Review ${count} ${count === 1 ? 'question' : 'questions'}`}</Link>
              : <button type="button" className={primary ? 'button-primary' : 'button'} disabled={busy || needsRole} onClick={() => void apply()}>{s.kind === 'new-role' ? 'Create role' : 'Apply'}</button>}
            {s.kind !== 'questions' && <button type="button" className="button-ghost" disabled={busy} onClick={() => setEditing(true)}>Edit</button>}
            <button type="button" className="button-ghost" disabled={busy} onClick={() => void act(() => dismissSuggestion(item.id, s.id), `Dismissed: ${sentence}.`)}>Dismiss</button>
          </div>
        </>
      )}
      {s.state === 'pending' && editing && <SuggestionEdit suggestion={s} busy={busy} serverErrors={serverErrors} onApply={(edit) => void apply(edit)} onCancel={() => { setEditing(false); setServerErrors({}); }} />}
      {s.state === 'applied' && (
        <div className="actions">
          <span className="suggestion-outcome">Applied</span>
          {s.kind === 'story-candidate' && <Link to="/story-bank">Open in Story bank</Link>}
          {s.kind === 'offer' && <Link to="/offers">Open in Offers</Link>}
          {s.change && <button type="button" className="button-ghost" disabled={busy} aria-label={`Undo ${sentence}`} onClick={() => void act(() => undoChange(s.change!), `Undid: ${sentence}.`)}>Undo</button>}
        </div>
      )}
      {s.state === 'dismissed' && (
        <div className="actions">
          <span className="suggestion-outcome">Dismissed</span>
          <button type="button" className="button-ghost" disabled={busy} aria-label={`Restore ${sentence}`} onClick={() => void act(() => restoreSuggestion(item.id, s.id), `Restored: ${sentence}.`)}>Restore</button>
        </div>
      )}
      {s.state === 'imported' && (
        <div className="actions">
          <span className="suggestion-outcome">Imported</span>
          {s.collection && <Link to={`/question-bank?${new URLSearchParams({ tab: 'collections', collection: s.collection }).toString()}`}>View collection</Link>}
        </div>
      )}
    </li>
  );
}

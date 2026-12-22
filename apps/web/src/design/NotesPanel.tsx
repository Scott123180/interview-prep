import { useState } from 'react';

interface NotesPanelProps {
  initial: string;
  onChange: (text: string) => void;
  status: string;
  disabled: boolean;
}

/** Markdown notes: requirements, numbers, decisions; saved with the session and sent to the interviewer and grader (wireframe note 3, FR-016). */
export function NotesPanel({ initial, onChange, status, disabled }: NotesPanelProps) {
  const [text, setText] = useState(initial);
  return (
    <section className="card design-notes" aria-labelledby="notes-title">
      <h2 id="notes-title">Notes</h2>
      <label htmlFor="design-notes" className="visually-hidden">Notes</label>
      <textarea
        id="design-notes" className="input textarea" rows={10} value={text} readOnly={disabled} aria-describedby="design-notes-help"
        onChange={(e) => { setText(e.target.value); onChange(e.target.value); }}
      />
      <p id="design-notes-help" className="hint">Requirements, numbers and decisions. Sent to the interviewer and the grader.</p>
      <p className="hint" aria-live="polite">{status}</p>
    </section>
  );
}

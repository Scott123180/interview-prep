interface NotesPanelProps {
  value: string;
  onChange: (text: string) => void;
  disabled: boolean;
}

/** Markdown notes: requirements, numbers, decisions; saved with the session and sent to the interviewer and grader (wireframe note 4, FR-016). The text is held by the round, so switching tabs keeps it. */
export function NotesPanel({ value, onChange, disabled }: NotesPanelProps) {
  return (
    <div className="design-notes">
      <label htmlFor="design-notes" className="visually-hidden">Notes</label>
      <textarea
        id="design-notes" className="input textarea" value={value} readOnly={disabled} aria-describedby="design-notes-help"
        placeholder="Requirements, numbers and decisions" onChange={(e) => onChange(e.target.value)}
      />
      <p id="design-notes-help" className="hint">Sent to the interviewer and the grader.</p>
    </div>
  );
}

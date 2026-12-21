import { type KeyboardEvent, useState } from 'react';

interface AnswerBoxProps {
  /** Why answering is not possible now; undefined when it is. */
  blocked: string | undefined;
  onSend: (answer: string) => Promise<boolean>;
}

function VoiceLater() {
  return (
    <>
      <button type="button" className="button" disabled aria-describedby="mic-later">Answer by voice</button>
      <span id="mic-later" className="badge">Voice answers arrive in M5</span>
    </>
  );
}

/** The typed answer: Send answer or Ctrl/Cmd+Enter; a disabled mic until M5 (FR-016, FR-017). */
export function AnswerBox({ blocked, onSend, draft, setDraft }: AnswerBoxProps & { draft: string; setDraft: (text: string) => void }) {
  const [sending, setSending] = useState(false);
  const disabled = blocked !== undefined || sending;
  async function send() {
    const answer = draft.trim();
    if (!answer || disabled) return;
    setSending(true);
    setDraft('');
    if (!(await onSend(answer))) setDraft(answer);
    setSending(false);
  }
  const sendKey = (event: KeyboardEvent) => event.key === 'Enter' && (event.ctrlKey || event.metaKey);
  return (
    <div className="answer-box card">
      <div className="field">
        <label htmlFor="answer">Your answer</label>
        <textarea id="answer" className="input textarea answer-input" rows={6} value={draft} disabled={disabled} aria-describedby="answer-help" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (sendKey(e)) { e.preventDefault(); void send(); } }} />
        <p id="answer-help" className="hint">{blocked ?? 'Press Ctrl+Enter (Cmd+Enter on a Mac) to send.'}</p>
      </div>
      <div className="actions">
        <button type="button" className="button-primary" disabled={disabled || draft.trim() === ''} onClick={() => void send()}>Send answer</button>
        <VoiceLater />
      </div>
    </div>
  );
}

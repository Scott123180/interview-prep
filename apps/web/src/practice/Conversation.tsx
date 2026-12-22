import type { TranscriptEntry } from '@interview-prep/shared';

const who = (e: TranscriptEntry) => (e.speaker === 'you' ? 'You' : e.kind === 'follow-up' ? 'Interviewer (follow-up)' : 'Interviewer');

interface ConversationProps {
  entries: readonly TranscriptEntry[];
  streaming: string | null;
  sentAnswer: string;
  /** Listening only: interviewer messages read "Text hidden" (017). */
  hideInterviewer?: boolean;
}

/** The conversation: a log of messages, the streaming reply, and an announcement of each finished turn (FR-013). */
export function Conversation({ entries, streaming, sentAnswer, hideInterviewer = false }: ConversationProps) {
  const shown = (text: string) => (hideInterviewer ? <span className="hint">Text hidden</span> : text);
  const lastInterviewer = [...entries].reverse().find((e) => e.speaker === 'interviewer');
  return (
    <>
      <div role="log" aria-label="Conversation">
      <ol className="chat">
        {entries.map((e, i) => (
          <li key={i} className={e.speaker === 'you' ? 'msg msg-you' : 'msg msg-ai'}>
            <span className="msg-who">{who(e)}</span>
            <p className="msg-text">{e.speaker === 'you' ? e.text : shown(e.text)}</p>
          </li>
        ))}
        {sentAnswer && (
          <li className="msg msg-you">
            <span className="msg-who">You</span>
            <p className="msg-text">{sentAnswer}</p>
          </li>
        )}
        {streaming !== null && (
          <li className="msg msg-ai" aria-busy="true">
            <span className="msg-who">Interviewer</span>
            <p className="msg-text">{shown(streaming || '…')}</p>
          </li>
        )}
      </ol>
      </div>
      <p role="status" className="visually-hidden">{streaming === null && lastInterviewer && !hideInterviewer ? `Interviewer: ${lastInterviewer.text}` : ''}</p>
    </>
  );
}

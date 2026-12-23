import type { SessionView } from '@interview-prep/shared';
import { type ReactNode, useState } from 'react';
import { lastInterviewerTurn } from '../speech/index.ts';
import { Conversation } from './Conversation.tsx';
import type { useLiveSession } from './useLiveSession.ts';

interface InterviewerPaneProps {
  view: SessionView;
  live: ReturnType<typeof useLiveSession>;
  /** The interviewer's voice controls (017). */
  voice: ReactNode;
  hideText: boolean;
  /** Extra line under the words (021's "Silent 0:40" tag). */
  extra?: ReactNode;
}

/** The interviewer's last (or streaming) turn; the full transcript on demand (020 wireframe note 4, 021 note 5). */
export function InterviewerPane({ view, live, voice, hideText, extra }: InterviewerPaneProps) {
  const [open, setOpen] = useState(false);
  const { streaming, sentAnswer } = live.state;
  const last = streaming ?? lastInterviewerTurn(view.transcript);
  return (
    <section className="card design-interviewer" aria-label="Interviewer">
      <h2 id="interviewer-title">Interviewer said</h2>
      <p className="msg-text" aria-busy={streaming !== null}>{hideText ? <span className="hint">Text hidden</span> : last || '…'}</p>
      <p role="status" className="visually-hidden">{streaming === null && last && !hideText ? `Interviewer: ${last}` : ''}</p>
      {extra}
      {voice}
      <div className="actions">
        <button type="button" className="button" aria-expanded={open} aria-controls="round-transcript" onClick={() => setOpen(!open)}>{open ? 'Hide transcript' : 'Show transcript'}</button>
      </div>
      {open && <div id="round-transcript"><Conversation entries={view.transcript} streaming={null} sentAnswer={sentAnswer} hideInterviewer={hideText} /></div>}
    </section>
  );
}

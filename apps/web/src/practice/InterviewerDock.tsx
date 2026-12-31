import type { SessionView } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { lastInterviewerTurn } from '../speech/index.ts';
import type { useLiveSession } from './useLiveSession.ts';

interface InterviewerDockProps {
  view: SessionView;
  live: ReturnType<typeof useLiveSession>;
  /** The interviewer's voice controls (017). */
  voice: ReactNode;
  hideText: boolean;
  /** The "Silent 0:40" tag (021). */
  silence: ReactNode;
  /** The interviewer suggests moving on (D-324). */
  suggested: { id: string; name: string } | null;
  onPhase: (phase: string) => void;
  onTranscript: () => void;
}

/** The latest turn (or the one streaming), voice controls, the silence tag and Transcript, under the problem (wireframe note 7). */
export function InterviewerDock({ view, live, voice, hideText, silence, suggested, onPhase, onTranscript }: InterviewerDockProps) {
  const { streaming } = live.state;
  const last = streaming ?? lastInterviewerTurn(view.transcript);
  const active = view.status === 'active';
  return (
    <>
      <div className="ws-dock-row">
        <h2 id="interviewer-title" className="ws-dock-title">Interviewer</h2>
        {silence}
        <span className="spacer" />
        <button type="button" className="button-ghost ws-compact" onClick={onTranscript}>Transcript</button>
      </div>
      <p className="msg-text ws-said" aria-busy={streaming !== null}>{hideText ? <span className="hint">Text hidden</span> : last || '…'}</p>
      <p role="status" className="visually-hidden">{streaming === null && last && !hideText ? `Interviewer: ${last}` : ''}</p>
      {/* The live region is always there, so a suggestion that arrives later is announced (D-324). */}
      <div className={suggested ? 'ws-dock-row' : 'visually-hidden'}>
        <p role="status" className="hint">{suggested ? `The interviewer suggests moving to ${suggested.name}.` : ''}</p>
        {suggested && <button type="button" className="button ws-compact" disabled={!active} onClick={() => onPhase(suggested.id)}>Move on</button>}
      </div>
      {voice}
    </>
  );
}

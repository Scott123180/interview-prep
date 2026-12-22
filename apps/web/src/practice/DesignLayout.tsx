import { type DesignView, phaseName, type SessionView } from '@interview-prep/shared';
import { type ReactNode, useState } from 'react';
import { DiagramPanel, NotesPanel, PhaseTracker, useDesignBoard } from '../design/index.ts';
import { lastInterviewerTurn } from '../speech/index.ts';
import { Conversation } from './Conversation.tsx';
import type { useLiveSession } from './useLiveSession.ts';

type Send = (answer: string, recording?: string) => Promise<boolean>;

interface DesignLayoutProps {
  view: SessionView & { design: DesignView };
  viewAt: number;
  live: ReturnType<typeof useLiveSession>;
  /** The 006 header, given the phase tag and what to do before the session ends (save the board). */
  header: (tag: string, beforeEnd: () => Promise<void>) => ReactNode;
  /** The interviewer's voice controls (017), the failure notice and the ending card of 006. */
  voice: ReactNode;
  problem: ReactNode;
  ending: ReactNode;
  /** 006/016's answer area, sending through `send` (which saves the board first). */
  answerArea: (send: Send) => ReactNode;
  hideText: boolean;
}

/** The interviewer's last (or streaming) turn; the full transcript on demand (wireframe note 4). */
function InterviewerPane({ view, live, voice, hideText }: Pick<DesignLayoutProps, 'view' | 'live' | 'voice' | 'hideText'>) {
  const [open, setOpen] = useState(false);
  const { streaming, sentAnswer } = live.state;
  const last = streaming ?? lastInterviewerTurn(view.transcript);
  return (
    <section className="card design-interviewer" aria-label="Interviewer">
      <h2 id="interviewer-title">Interviewer said</h2>
      <p className="msg-text" aria-busy={streaming !== null}>{hideText ? <span className="hint">Text hidden</span> : last || '…'}</p>
      <p role="status" className="visually-hidden">{streaming === null && last && !hideText ? `Interviewer: ${last}` : ''}</p>
      {voice}
      <div className="actions">
        <button type="button" className="button" aria-expanded={open} aria-controls="design-transcript" onClick={() => setOpen(!open)}>{open ? 'Hide transcript' : 'Show transcript'}</button>
      </div>
      {open && <div id="design-transcript"><Conversation entries={view.transcript} streaming={null} sentAnswer={sentAnswer} hideInterviewer={hideText} /></div>}
    </section>
  );
}

/** A live system design round: phases, diagram, notes, the interviewer and the answer area (wireframe `live-system-design`). */
export function DesignLayout({ view, viewAt, live, header, voice, problem, ending, answerArea, hideText }: DesignLayoutProps) {
  const { design } = view;
  const board = useDesignBoard(view.id, design.diagram);
  const active = view.status === 'active';
  const send: Send = async (answer, recording) => {
    await board.flush();
    return live.send(answer, recording);
  };
  return (
    <>
      {header(`Phase: ${phaseName(design.phase)}`, board.flush)}
      <section className="card design-question" aria-labelledby="design-question-title">
        <h2 id="design-question-title">Design question</h2>
        <p>{view.questions[0]?.title ?? 'Starting…'}</p>
      </section>
      <div className="design-layout">
        <PhaseTracker design={design} viewAt={viewAt} running={active && !view.paused} disabled={!active} onPhase={(p) => void live.setPhase(p)} />
        <DiagramPanel id={view.id} diagram={board.diagram} status={board.status} failed={board.failed} readOnly={!active} onScene={board.changeScene} />
        <NotesPanel initial={design.notes} onChange={board.changeNotes} status={board.status} disabled={!active} />
      </div>
      <InterviewerPane view={view} live={live} voice={voice} hideText={hideText} />
      {problem}
      {active ? answerArea(send) : ending}
    </>
  );
}

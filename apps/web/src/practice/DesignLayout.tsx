import { type DesignView, phaseName, type SessionView } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { DiagramPanel, NotesPanel, PhaseTracker, useDesignBoard } from '../design/index.ts';
import { InterviewerPane } from './InterviewerPane.tsx';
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
        <PhaseTracker phases={design.phases} suggested={design.suggested ? { id: design.suggested, name: phaseName(design.suggested) } : null} viewAt={viewAt} running={active && !view.paused} disabled={!active} onPhase={(p) => void live.setPhase(p)} />
        <DiagramPanel id={view.id} diagram={board.diagram} status={board.status} failed={board.failed} readOnly={!active} onScene={board.changeScene} />
        <NotesPanel initial={design.notes} onChange={board.changeNotes} status={board.status} disabled={!active} />
      </div>
      <InterviewerPane view={view} live={live} voice={voice} hideText={hideText} />
      {problem}
      {active ? answerArea(send) : ending}
    </>
  );
}

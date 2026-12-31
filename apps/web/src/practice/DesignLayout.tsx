import { type DesignView, phaseName, type SessionView } from '@interview-prep/shared';
import { type ReactNode, useState } from 'react';
import { Console, type Shortcut, useWorkspaceSizes, Workspace } from '../coding/workspace/index.ts';
import { DiagramPanel, NotesPanel, useDesignBoard } from '../design/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { Conversation } from './Conversation.tsx';
import { DesignProblem } from './DesignProblem.tsx';
import { InterviewerDock } from './InterviewerDock.tsx';
import { type RoundControls, RoundHeader } from './RoundHeader.tsx';
import type { useLiveSession } from './useLiveSession.ts';

type Send = (answer: string, recording?: string) => Promise<boolean>;
type DesignSession = SessionView & { design: DesignView };

interface DesignLayoutProps {
  view: DesignSession;
  viewAt: number;
  live: ReturnType<typeof useLiveSession>;
  /** Pause, Resume and End for the round's header. */
  controls: RoundControls;
  /** The interviewer's voice controls (017, compact). */
  voice: ReactNode;
  /** The failure notice of 006. */
  problem: ReactNode;
  ending: ReactNode;
  /** 006/016's answer area, sending through `send` (which saves the board first). */
  answerArea: (send: Send) => ReactNode;
  hideText: boolean;
}

export const DESIGN_SHORTCUTS: readonly Shortcut[] = [
  { keys: 'Space', what: 'Push to talk, outside text fields and the canvas' },
  { keys: 'Ctrl+Shift+M', what: 'Start and stop push to talk, also on the canvas' },
  { keys: 'F6 / Shift+F6', what: 'Move between problem, interviewer, diagram and notes' },
  { keys: '?', what: 'This list' },
];

const DESIGN_AREAS = [{ id: 'problem', label: 'Problem' }, { id: 'diagram', label: 'Diagram' }, { id: 'notes', label: 'Notes' }, { id: 'talk', label: 'Interviewer' }];
const PANE_TABS = [{ id: 'problem', label: 'Problem' }, { id: 'transcript', label: 'Transcript' }];

/** The notes pane's head line: the board's save state, always shown (D-579). */
const saveLine = (board: { status: string; failed: boolean }) => (board.failed ? 'Not saved' : board.status || 'Saved as you go');

/** The notes, held here so switching tabs keeps them, and the notes pane's tab and fold (wireframe note 4). */
function useNotesPane(initial: string, onChange: (text: string) => void) {
  const [text, setText] = useState(initial);
  const [tab, setTab] = useState('notes');
  const [open, setOpen] = useState(true);
  const change = (next: string) => {
    setText(next);
    onChange(next);
  };
  return { text, change, tab, setTab, open, toggle: () => setOpen((o) => !o) };
}

/** A live system design round in one window: problem and interviewer on the left, diagram over notes on the right (wireframe `live-system-design`, 037). */
export function DesignLayout({ view, viewAt, live, controls, voice, problem, ending, answerArea, hideText }: DesignLayoutProps) {
  const { design } = view;
  const board = useDesignBoard(view.id, design.diagram);
  const notes = useNotesPane(design.notes, board.changeNotes);
  const [pane, setPane] = useState('problem');
  const sizes = useWorkspaceSizes('design');
  const active = view.status === 'active';
  const send: Send = async (answer, recording) => {
    await board.flush();
    return live.send(answer, recording);
  };
  const suggested = design.suggested ? { id: design.suggested, name: phaseName(design.suggested) } : null;
  const panes: Record<string, ReactNode> = {
    problem: <DesignProblem view={view} hideText={hideText} />,
    transcript: <Conversation entries={view.transcript} streaming={null} sentAnswer={live.state.sentAnswer} hideInterviewer={hideText} />,
  };
  return (
    <Workspace
      label="System design round" areasLabel="Round areas" areas={DESIGN_AREAS} sizes={sizes} shortcuts={DESIGN_SHORTCUTS} actions={{}}
      header={(openHelp) => <RoundHeader view={view} viewAt={viewAt} phases={design.phases} onPhase={(p) => void live.setPhase(p)} controls={controls} beforeEnd={board.flush} onHelp={openHelp} />}
      problem={
        <>
          <Tabs label="Problem pane" idPrefix="design-pane" variant="pane" tabs={PANE_TABS} selected={pane} onSelect={setPane} />
          <div className="ws-scroll" role="tabpanel" tabIndex={0} id={`design-pane-panel-${pane}`} aria-labelledby={`design-pane-tab-${pane}`}>{panes[pane]}</div>
        </>
      }
      dock={{
        talk: <InterviewerDock view={view} live={live} voice={voice} hideText={hideText} silence={null} suggested={suggested} onPhase={(p) => void live.setPhase(p)} onTranscript={() => setPane('transcript')} />,
        input: <>{problem}{active ? answerArea(send) : ending}</>,
      }}
      main={{ area: 'diagram', label: 'Diagram', node: <DiagramPanel id={view.id} saveError={board.failed ? board.status : ''} readOnly={!active} onScene={board.changeScene} /> }}
      lower={{
        area: 'notes', label: 'Notes', open: notes.open, node: (
          <Console
            idPrefix="design-notes-pane" selected={notes.tab} onSelect={notes.setTab} open={notes.open} onToggle={notes.toggle} summary={saveLine(board)} failed={board.failed}
            tabs={[
              { id: 'notes', label: 'Notes', content: <NotesPanel value={notes.text} onChange={notes.change} disabled={!active} /> },
              { id: 'sees', label: 'What the interviewer sees', content: <pre className="design-sees">{board.diagram}</pre> },
            ]}
          />
        ),
      }}
    />
  );
}

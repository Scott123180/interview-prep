import { type CodingView, codingPhaseName, formatClock, type RunMode, type SessionView } from '@interview-prep/shared';
import { type ReactNode, useCallback, useState } from 'react';
import { CodePanel, HintLadder, nudge, ProblemPanel, requestHint, runCode, runLine, TestList, useCodeDraft, useSilence } from '../coding/index.ts';
import { Console, type Shortcut, useWorkspaceSizes, Workspace } from '../coding/workspace/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { Conversation } from './Conversation.tsx';
import { InterviewerDock } from './InterviewerDock.tsx';
import { type RoundControls, RoundHeader } from './RoundHeader.tsx';
import type { useLiveSession } from './useLiveSession.ts';

type Send = (answer: string, recording?: string) => Promise<boolean>;
type CodingSession = SessionView & { coding: CodingView };

interface CodingLayoutProps {
  view: CodingSession;
  viewAt: number;
  live: ReturnType<typeof useLiveSession>;
  /** Pause, Resume and End for the round's header. */
  controls: RoundControls;
  voice: ReactNode;
  problem: ReactNode;
  ending: ReactNode;
  answerArea: (send: Send) => ReactNode;
  hideText: boolean;
  /** The typed answer so far: typing it is not silence. */
  answerDraft: string;
  /** A voice answer is being recorded: speaking is not silence (FR-014). */
  recording?: boolean;
}

export const ROUND_SHORTCUTS: readonly Shortcut[] = [
  { keys: 'Ctrl+Enter', what: 'Run tests' },
  { keys: 'Ctrl+Shift+Enter', what: 'Submit' },
  { keys: 'Space', what: 'Push to talk, outside the editor' },
  { keys: 'Ctrl+Shift+M', what: 'Start and stop push to talk, also in the editor' },
  { keys: 'F6 / Shift+F6', what: 'Move between problem, interviewer, editor and test results' },
  { keys: 'Escape, then Tab', what: 'Leave the editor' },
  { keys: '?', what: 'This list' },
];

const ROUND_AREAS = [{ id: 'problem', label: 'Problem' }, { id: 'code', label: 'Code' }, { id: 'tests', label: 'Tests' }, { id: 'talk', label: 'Interviewer' }];

/** Edits, answers, hints, interviewer turns and runs restart the silence clock (FR-014). */
function useActivity(view: CodingSession, streaming: boolean, running: boolean, answerDraft: string) {
  const [edits, setEdits] = useState(0);
  const touch = useCallback(() => setEdits((n) => n + 1), []);
  return { activityKey: `${view.transcript.length}|${streaming}|${running}|${view.paused}|${view.coding.hints.length}|${edits}|${answerDraft}`, touch };
}

/** Run, hint and the console's state for the round. */
function useRoundActions(view: CodingSession, live: ReturnType<typeof useLiveSession>, draft: ReturnType<typeof useCodeDraft>) {
  const [running, setRunning] = useState(false);
  const [hint, setHint] = useState({ busy: false, note: '' });
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState('tests');
  async function run(mode: RunMode) {
    if (running) return;
    setRunning(true);
    setConsoleOpen(true);
    setConsoleTab('tests');
    const body = draft.take();
    // Saves already queued go first: one landing after the run would put older code back.
    await draft.flush();
    const result = await runCode(view.id, { mode, ...body });
    setRunning(false);
    if (result.ok) live.setView(result.data.session);
    else live.setError(result.error.message);
  }
  async function nextHint() {
    setHint({ busy: true, note: '' });
    const result = await requestHint(view.id);
    setHint({ busy: false, note: result.ok ? (result.data.note ?? '') : '' });
    if (result.ok) live.setView(result.data.session);
    else live.setError(result.error.message);
  }
  return { running, hint, run, nextHint, consoleOpen, toggleConsole: () => setConsoleOpen((o) => !o), consoleTab, setConsoleTab };
}

/** A live coding round in one window: problem pane with the interviewer docked, editor and console (wireframe `live-coding`, 036). */
export function CodingLayout({ view, viewAt, live, controls, voice, problem, ending, answerArea, hideText, answerDraft, recording = false }: CodingLayoutProps) {
  const { coding } = view;
  const streaming = live.state.streaming !== null;
  const [pane, setPane] = useState('problem');
  const sizes = useWorkspaceSizes('round');
  const { activityKey, touch } = useActivity(view, streaming, recording, answerDraft);
  const draft = useCodeDraft(view.id, coding, touch);
  const act = useRoundActions(view, live, draft);
  const active = view.status === 'active';
  const send: Send = async (answer, rec) => {
    await draft.flush();
    return live.send(answer, rec);
  };
  const suppressed = !active || view.paused || streaming || view.busy || view.phase !== 'answer' || act.running || recording;
  const silence = useSilence({
    activityKey: `${activityKey}|${act.running}`, silenceMs: coding.silenceMs, suppressed,
    // A refused nudge (the server saw activity this page did not) is not an error to show.
    onDue: () => void nudge(view.id).then((r) => r.ok && live.setView(r.data)),
  });
  const suggested = coding.suggested ? { id: coding.suggested, name: codingPhaseName(coding.suggested) } : null;
  const tag = silence.showTag ? <span className="badge silent-tag">Silent {formatClock(silence.silentMs)}</span> : null;
  const canRun = active && !view.paused && !act.running && !coding.running;
  const hintCount = coding.problem?.hintCount ?? 0;
  const paneTabs = [{ id: 'problem', label: 'Problem' }, { id: 'hints', label: 'Hints', badge: `${coding.hints.length} of ${hintCount}` }, { id: 'transcript', label: 'Transcript' }];
  const panes: Record<string, ReactNode> = {
    problem: <ProblemPanel problem={coding.problem} language={draft.language} />,
    hints: <HintLadder hints={coding.hints} hintCount={hintCount} busy={act.hint.busy} disabled={!active} note={act.hint.note} onHint={() => void act.nextHint()} />,
    transcript: <Conversation entries={view.transcript} streaming={null} sentAnswer={live.state.sentAnswer} hideInterviewer={hideText} />,
  };
  const last = coding.lastRun;
  return (
    <Workspace
      label="Coding round" areasLabel="Round areas" areas={ROUND_AREAS} sizes={sizes} shortcuts={ROUND_SHORTCUTS}
      actions={{ run: () => canRun && void act.run('run'), submit: () => canRun && void act.run('submit') }}
      header={(openHelp) => <RoundHeader view={view} viewAt={viewAt} phases={coding.phases} onPhase={(p) => void live.setPhase(p)} controls={controls} beforeEnd={draft.flush} onHelp={openHelp} />}
      problem={
        <>
          <Tabs label="Problem pane" idPrefix="round-pane" variant="pane" tabs={paneTabs} selected={pane} onSelect={setPane} />
          <div className="ws-scroll" role="tabpanel" tabIndex={0} id={`round-pane-panel-${pane}`} aria-labelledby={`round-pane-tab-${pane}`}>{panes[pane]}</div>
        </>
      }
      dock={{
        talk: <InterviewerDock view={view} live={live} voice={voice} hideText={hideText} silence={tag} suggested={suggested} onPhase={(p) => void live.setPhase(p)} onTranscript={() => setPane('transcript')} />,
        input: <>{problem}{active ? answerArea(send) : ending}</>,
      }}
      main={{ area: 'code', label: 'Code', node: <CodePanel draft={draft} running={act.running || coding.running} disabled={!active || view.paused} onRun={(mode) => void act.run(mode)} /> }}
      lower={{
        area: 'tests', label: 'Test results', open: act.consoleOpen, node: (
          <Console
            idPrefix="round-console" selected={act.consoleTab} onSelect={act.setConsoleTab} open={act.consoleOpen} onToggle={act.toggleConsole}
            summary={runLine(last, act.running)} failed={last !== null && last.status !== 'completed'}
            tabs={[
              { id: 'tests', label: 'Tests', content: <TestList run={last} running={act.running} empty="Run tests checks the examples. Submit also runs hidden tests and shows only how many pass. Ctrl+Enter runs, Ctrl+Shift+Enter submits." /> },
              { id: 'output', label: 'Output', content: <pre className="test-output">{last?.output || '(nothing printed)'}</pre> },
            ]}
          />
        ),
      }}
    />
  );
}

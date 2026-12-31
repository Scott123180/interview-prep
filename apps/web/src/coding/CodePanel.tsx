import { type Language, LANGUAGE_NAMES, type RuntimesView, type RunMode } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getRuntimes } from './api.ts';
import { LazyEditor } from './LazyEditor.tsx';
import type { CodeDraft } from './useCodeDraft.ts';

/**
 * Which languages can run here: the container tool and each language's image (033, FR-014). Read
 * again after each run, so a language set up in Settings meanwhile shows as ready.
 */
export function useRuntimes(running = false): RuntimesView | undefined {
  const [runtimes, setRuntimes] = useState<RuntimesView | undefined>(undefined);
  useEffect(() => {
    if (running) return;
    let active = true;
    void getRuntimes().then((r) => active && r.ok && setRuntimes(r.data));
    return () => void (active = false);
  }, [running]);
  return runtimes;
}

interface CodePanelProps {
  draft: CodeDraft;
  running: boolean;
  /** The session ended (or is paused): no edits, no runs. */
  disabled: boolean;
  onRun: (mode: RunMode) => void;
  /** The primary action: Run tests in the round, Submit in solo practice (wireframe notes 4). */
  primary?: RunMode;
}

/** Language, Reset, Submit and Run tests over an editor that fills its pane (wireframe note 4, 5; FR-006 to FR-012). */
export function CodePanel({ draft, running, disabled, onRun, primary = 'run' }: CodePanelProps) {
  const runtimes = useRuntimes(running);
  const status = runtimes?.languages[draft.language];
  const missing = status && !status.available ? status.message : null;
  function reset() {
    if (window.confirm(`Replace your ${LANGUAGE_NAMES[draft.language]} code with the starter code?`)) draft.reset();
  }
  const off = disabled || running;
  const kind = (mode: RunMode) => (mode === primary ? 'button-primary ws-compact' : 'button ws-compact');
  return (
    <div className="ws-code-inner">
      <div className="ws-toolbar">
        <select className="input ws-compact" aria-label="Language" value={draft.language} disabled={off} onChange={(e) => draft.switchLanguage(e.target.value as Language)}>
          {draft.languages.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}{runtimes && !runtimes.languages[l].available ? ' (not set up)' : ''}</option>)}
        </select>
        <button type="button" className="button-ghost ws-compact" disabled={off} onClick={reset}>Reset to starter</button>
        <span className="spacer" />
        <span aria-live="polite" className={draft.failed ? 'hint ws-save status-error' : 'hint ws-save'}>{draft.status}</span>
        {(primary === 'run' ? (['submit', 'run'] as const) : (['run', 'submit'] as const)).map((mode) => (
          <button key={mode} type="button" className={kind(mode)} disabled={off} onClick={() => onRun(mode)}>
            {mode === 'run' ? (running ? 'Running…' : 'Run tests') : 'Submit'}
          </button>
        ))}
      </div>
      {missing && <p role="alert" className="notice-warning ws-notice">{missing} <Link to="/settings#code-runner-title">Open Settings › Code runner</Link></p>}
      <LazyEditor fill value={draft.code} language={draft.language} label={`Code editor, ${LANGUAGE_NAMES[draft.language]}`} describedBy="editor-keys" readOnly={disabled} onChange={draft.change} />
      <p id="editor-keys" className="visually-hidden">Tab indents. Press Escape, then Tab, to leave the editor. Ctrl+Enter runs the tests, Ctrl+Shift+Enter submits.</p>
    </div>
  );
}

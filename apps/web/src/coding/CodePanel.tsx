import { type Language, LANGUAGE_NAMES, LANGUAGES, type RuntimesView, type RunMode } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { getRuntimes } from './api.ts';
import { LazyEditor } from './LazyEditor.tsx';
import type { CodeDraft } from './useCodeDraft.ts';

/** Which languages can run here; Python may be missing (FR-011). */
export function useRuntimes(): RuntimesView | undefined {
  const [runtimes, setRuntimes] = useState<RuntimesView | undefined>(undefined);
  useEffect(() => {
    let active = true;
    void getRuntimes().then((r) => active && r.ok && setRuntimes(r.data));
    return () => void (active = false);
  }, []);
  return runtimes;
}

interface CodePanelProps {
  draft: CodeDraft;
  running: boolean;
  /** The session ended (or is paused): no edits, no runs. */
  disabled: boolean;
  onRun: (mode: RunMode) => void;
}

/** Language, the editor, Reset, Run tests and Submit (wireframe note 2, FR-006 to FR-012). */
export function CodePanel({ draft, running, disabled, onRun }: CodePanelProps) {
  const runtimes = useRuntimes();
  const missing = runtimes && !runtimes[draft.language].available ? runtimes[draft.language].message : null;
  function reset() {
    if (window.confirm(`Replace your ${LANGUAGE_NAMES[draft.language]} code with the starter code?`)) draft.reset();
  }
  return (
    <section className="card coding-code" aria-labelledby="code-title">
      <div className="coding-toolbar">
        <h2 id="code-title">Your code</h2>
        <label className="coding-language">
          Language{' '}
          <select className="input" value={draft.language} disabled={disabled || running} onChange={(e) => draft.switchLanguage(e.target.value as Language)}>
            {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}
          </select>
        </label>
        <span className="spacer" />
        <button type="button" className="button-ghost" disabled={disabled || running} onClick={reset}>Reset to starter</button>
        <button type="button" className="button" disabled={disabled || running} onClick={() => onRun('submit')}>Submit</button>
        <button type="button" className="button-primary" disabled={disabled || running} onClick={() => onRun('run')}>{running ? 'Running…' : 'Run tests'}</button>
      </div>
      {missing && <p role="alert" className="notice-warning">{missing}</p>}
      <LazyEditor value={draft.code} language={draft.language} label={`Code editor, ${LANGUAGE_NAMES[draft.language]}`} describedBy="editor-keys" readOnly={disabled} onChange={draft.change} />
      <p className="hint coding-editor-foot">
        <span id="editor-keys">Tab indents. Press Escape, then Tab, to leave the editor.</span>{' '}
        <span aria-live="polite" className={draft.failed ? 'status-error' : undefined}>{draft.status}</span>
      </p>
      <p className="hint">Run tests checks the examples. Submit also runs hidden tests and shows only how many pass.</p>
    </section>
  );
}

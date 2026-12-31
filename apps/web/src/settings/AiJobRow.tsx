import type { AiSettingsView, AiTestResult, JobRow, JobSetting, ProviderId } from '@interview-prep/shared';
import { describeModel, effortOptions, modelOptions, type Option, providerHint, providerOptions, switchModel, switchProvider } from './aiRows.ts';

/** A test in flight or done; `tested` is the setting the test ran with, named in the result (025). */
export type TestState = { kind: 'testing' } | { kind: 'tested'; result: AiTestResult; tested: JobSetting } | undefined;

interface Props {
  row: JobRow;
  /** The setting shown: a pending save, else the saved one. */
  setting: JobSetting;
  view: AiSettingsView;
  test: TestState;
  busy: boolean;
  onChange: (setting: JobSetting) => void;
  onTest: () => void;
}

interface SelectProps {
  label: string;
  value: string;
  options: Option[];
  disabled: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
}

function Select({ label, value, options, disabled, describedBy, onChange }: SelectProps) {
  return (
    <select className="input select" aria-label={label} aria-describedby={describedBy} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
      ))}
    </select>
  );
}

/** The Status cell: a test outcome when there is one, else the row's readiness (025: says what passed). */
function statusOf(row: JobRow, test: TestState, view: AiSettingsView): { text: string; tone: 'ok' | 'error' | 'neutral' } {
  if (test?.kind === 'testing') return { text: 'Testing…', tone: 'neutral' };
  if (test?.kind === 'tested') {
    const { result } = test;
    if (!result.ok) return { text: `Failed: ${result.message}`, tone: 'error' };
    return { text: `Passed: ${describeModel(test.tested, view)} answered in ${(result.durationMs / 1000).toFixed(1)} s`, tone: 'ok' };
  }
  return { text: row.status.message, tone: row.status.state === 'ready' ? 'ok' : 'error' };
}

/**
 * One job row of Settings › AI, per job (005 contracts/ui.md, 025 contracts/ui.md). Explicit table
 * roles keep it a table for screen readers when narrow screens stack it; `data-label` names each
 * cell in that layout.
 */
export function AiJobRow({ row, setting, view, test, busy, onChange, onTest }: Props) {
  const status = statusOf(row, test, view);
  const hint = providerHint(row.job, setting, view);
  const hintId = `ai-${row.job}-provider-hint`;
  return (
    <tr role="row">
      <th scope="row" role="rowheader">{row.label}</th>
      <td role="cell" data-label="Provider">
        <Select label={`${row.label} provider`} value={setting.provider} options={providerOptions(row.job, setting, view)} disabled={busy}
          describedBy={hint ? hintId : undefined} onChange={(v) => onChange(switchProvider(row.job, v as ProviderId, view))} />
        {hint && <span id={hintId} className="hint ai-cell-hint">{hint}</span>}
      </td>
      <td role="cell" data-label="Model">
        <Select label={`${row.label} model`} value={setting.model} options={modelOptions(setting, view)} disabled={busy}
          onChange={(v) => onChange(switchModel(setting, v, view))} />
      </td>
      <td role="cell" data-label="Effort">
        <Select label={`${row.label} effort`} value={setting.effort} options={effortOptions(setting, view)} disabled={busy}
          onChange={(v) => onChange({ ...setting, effort: v as JobSetting['effort'] })} />
        {row.webTools && <span className="hint ai-cell-hint">web tools</span>}
      </td>
      <td role="cell" data-label="Status" className={`ai-status ai-status-${status.tone}`}>{status.text}</td>
      <td role="cell" data-label="Test">
        <button type="button" className="button" aria-label={`Test model for ${row.label}`} disabled={busy || test?.kind === 'testing'} onClick={onTest}>Test model</button>
      </td>
    </tr>
  );
}

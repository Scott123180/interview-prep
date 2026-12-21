import type { AiSettingsView, AiTestResult, JobRow, JobSetting, ProviderId } from '@interview-prep/shared';
import { effortOptions, modelOptions, type Option, providerOptions, switchModel, switchProvider } from './aiRows.ts';

export type TestState = { kind: 'testing' } | { kind: 'tested'; result: AiTestResult } | undefined;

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

function Select({ label, value, options, disabled, onChange }: { label: string; value: string; options: Option[]; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <select className="input select" aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
      ))}
    </select>
  );
}

/** The Status cell: a test outcome when there is one, else the row's readiness. */
function statusOf(row: JobRow, test: TestState): { text: string; tone: 'ok' | 'error' | 'neutral' } {
  if (test?.kind === 'testing') return { text: 'Testing…', tone: 'neutral' };
  if (test?.kind === 'tested') {
    const { result } = test;
    return result.ok ? { text: `works · ${(result.durationMs / 1000).toFixed(1)} s`, tone: 'ok' } : { text: result.message, tone: 'error' };
  }
  return { text: row.status.message, tone: row.status.state === 'ready' ? 'ok' : 'error' };
}

/** One job row of Settings › AI, per job (contracts/ui.md). */
export function AiJobRow({ row, setting, view, test, busy, onChange, onTest }: Props) {
  const status = statusOf(row, test);
  return (
    <tr>
      <th scope="row">{row.label}</th>
      <td>
        <Select label={`${row.label} provider`} value={setting.provider} options={providerOptions(row.job, setting, view)} disabled={busy}
          onChange={(v) => onChange(switchProvider(row.job, v as ProviderId, view))} />
      </td>
      <td>
        <Select label={`${row.label} model`} value={setting.model} options={modelOptions(setting, view)} disabled={busy}
          onChange={(v) => onChange(switchModel(setting, v, view))} />
      </td>
      <td>
        <Select label={`${row.label} effort`} value={setting.effort} options={effortOptions(setting, view)} disabled={busy}
          onChange={(v) => onChange({ ...setting, effort: v as JobSetting['effort'] })} />
        {row.webTools && <span className="hint"> web tools</span>}
      </td>
      <td className={`ai-status ai-status-${status.tone}`}>{status.text}</td>
      <td>
        <button type="button" className="button" aria-label={`Test ${row.label}`} disabled={busy || test?.kind === 'testing'} onClick={onTest}>Test</button>
      </td>
    </tr>
  );
}

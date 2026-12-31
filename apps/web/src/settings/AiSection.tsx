import { type AiJob, type AiSettingsView, CLI_LABELS, DEFAULT_JOB_SETTINGS, type JobSetting } from '@interview-prep/shared';
import { useRef, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { useApi } from '../api/useApi.ts';
import { getTts } from '../speech/index.ts';
import { getStt } from '../voice/index.ts';
import { getAi, refreshAi, restoreAi, saveJob, testJob } from './aiApi.ts';
import { AiJobRow, type TestState } from './AiJobRow.tsx';
import { describeSetting } from './aiRows.ts';
import { type DefaultChange, RestoreDefaults } from './RestoreDefaults.tsx';

type Announcement = { text: string; tone: 'success' | 'error' | 'neutral' };

const WHAT_A_TEST_DOES =
  "Test model sends one short prompt to the job's provider and model at its effort and checks that a usable answer comes back. Each test uses a little of that CLI's plan.";

const LEAVES_THE_MACHINE =
  'Cloud jobs send transcripts, role and plan data to the provider you choose (Anthropic for Claude, Google for Gemini). ' +
  'Audio never leaves this computer. If a provider fails, the app tells you and never switches provider on its own.';

function CliLines({ view }: { view: AiSettingsView }) {
  return (
    <ul className="plain-list ai-cli-lines">
      {view.providers.map((p) => (
        <li key={p.provider}>
          <strong>{CLI_LABELS[p.provider]}:</strong> <span className={p.problem ? 'status-error' : 'status-success'}>{p.message}</span>
        </li>
      ))}
    </ul>
  );
}

/** A local engine's row: it is set up in its own section, so the row points there with its status. */
function LocalRow({ name, engine, link, linkText, status }: { name: string; engine: string; link: string; linkText: string; status: string }) {
  return (
    <tr role="row" className="ai-local-row">
      <th scope="row" role="rowheader">{name}</th>
      <td role="cell" colSpan={3} data-label="Runs">{engine} · <a href={link}>{linkText}</a></td>
      <td role="cell" data-label="Status">{status}</td>
      <td role="cell" className="ai-empty-cell" />
    </tr>
  );
}

/** Speech to text is set up in its own section (016); this row points there with its status. */
function SpeechRow() {
  const { state } = useApi(getStt, 'stt');
  const status = state.kind === 'ok' ? state.data.status.message : state.kind === 'error' ? state.error.message : 'Checking…';
  return <LocalRow name="Speech to text" engine="Local sidecar, faster-whisper" link="#speech-title" linkText="see Speech to text below" status={status} />;
}

/** Voices are set up in their own section (017); this row points there with their status. */
function VoicesRow() {
  const { state } = useApi(getTts, 'tts');
  const status = state.kind === 'ok' ? state.data.status.message : state.kind === 'error' ? state.error.message : 'Checking…';
  return <LocalRow name="Voices" engine="Local sidecar, Piper" link="#voices-title" linkText="see Voices below" status={status} />;
}

function SpeechRows() {
  return (
    <>
      <SpeechRow />
      <VoicesRow />
    </>
  );
}

function SettingsFiles({ view }: { view: AiSettingsView }) {
  return (
    <>
      {view.configErrors.map((e) => (
        <p key={`${e.file}:${e.field}`} className="notice-warning">
          <code>{e.file}</code> has a problem in "{e.field}": {e.message} The default is used until it is fixed.
        </p>
      ))}
      <p className="hint">AI settings are stored in <code>{view.personalFile}</code>; the defaults are in <code>config/ai.yaml</code>.</p>
    </>
  );
}

/** State and actions of the AI box: pending saves, test results and the announcement. */
function useAiSettings() {
  const { state } = useApi(getAi);
  const [view, setView] = useState<AiSettingsView>();
  const [pending, setPending] = useState<Partial<Record<AiJob, JobSetting>>>({});
  const [tests, setTests] = useState<Partial<Record<AiJob, TestState>>>({});
  const [testingAll, setTestingAll] = useState(false);
  const [announcement, setAnnouncement] = useState<Announcement>();
  /** Bumped per job by each test and change, so an answer for an older setting is dropped. */
  const testRuns = useRef<Partial<Record<AiJob, number>>>({});
  const nextRun = (job: AiJob) => (testRuns.current[job] = (testRuns.current[job] ?? 0) + 1);
  const current = view ?? (state.kind === 'ok' ? state.data : undefined);
  const fail = (error: RequestError) => setAnnouncement({ text: error.message, tone: 'error' });

  async function change(job: AiJob, label: string, setting: JobSetting) {
    setPending((p) => ({ ...p, [job]: setting }));
    nextRun(job);
    setTests((t) => ({ ...t, [job]: undefined }));
    const result = await saveJob(job, setting);
    setPending((p) => ({ ...p, [job]: undefined }));
    if (!result.ok) return fail(result.error);
    setView(result.data);
    setAnnouncement({ text: `Saved: ${label} uses ${describeSetting(setting, result.data)}.`, tone: 'success' });
  }

  async function test(job: AiJob) {
    const run = nextRun(job);
    const row = current?.jobs.find((j) => j.job === job);
    const tested = pending[job] ?? row?.setting ?? DEFAULT_JOB_SETTINGS[job];
    setTests((t) => ({ ...t, [job]: { kind: 'testing' } }));
    const result = await testJob(job);
    if (testRuns.current[job] !== run) return false;
    if (!result.ok) {
      setTests((t) => ({ ...t, [job]: undefined }));
      fail(result.error);
      return false;
    }
    setTests((t) => ({ ...t, [job]: { kind: 'tested', result: result.data, tested } }));
    return result.data.ok;
  }

  async function testAll(jobs: AiJob[]) {
    setTestingAll(true);
    setAnnouncement({ text: 'Testing every job’s model, one at a time…', tone: 'neutral' });
    let works = 0;
    for (const job of jobs) if (await test(job)) works += 1;
    setTestingAll(false);
    setAnnouncement({ text: `Tested ${jobs.length} jobs: ${works} passed, ${jobs.length - works} failed.`, tone: works === jobs.length ? 'success' : 'error' });
  }

  async function restore(changed: DefaultChange[]) {
    setTests({});
    const result = await restoreAi();
    if (!result.ok) return fail(result.error);
    setView(result.data);
    setAnnouncement({ text: `Defaults restored: ${changed.map((c) => c.label).join(', ')}.`, tone: 'success' });
  }

  async function refresh() {
    setAnnouncement({ text: 'Checking the CLIs…', tone: 'neutral' });
    const result = await refreshAi();
    if (!result.ok) return fail(result.error);
    setView(result.data);
    setAnnouncement({ text: 'Status refreshed.', tone: 'success' });
  }

  return { state, view: current, pending, tests, testingAll, announcement, change, test, testAll, restore, refresh };
}

function AiTable({ ai, view }: { ai: ReturnType<typeof useAiSettings>; view: AiSettingsView }) {
  return (
    <div className="table-wrap ai-table-wrap">
      {/* Explicit roles: narrow screens restyle the rows as blocks, and the table must stay a table (025). */}
      <table className="ai-table" role="table">
        <caption className="visually-hidden">AI provider, model and effort per job</caption>
        <thead role="rowgroup"><tr role="row">{['Job', 'Provider', 'Model', 'Effort', 'Status', 'Test'].map((h) => <th key={h} scope="col" role="columnheader">{h}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {view.jobs.map((row) => (
            <AiJobRow key={row.job} row={row} view={view} setting={ai.pending[row.job] ?? row.setting} test={ai.tests[row.job]}
              busy={ai.testingAll || ai.pending[row.job] !== undefined}
              onChange={(setting) => void ai.change(row.job, row.label, setting)} onTest={() => void ai.test(row.job)} />
          ))}
          <SpeechRows />
        </tbody>
      </table>
    </div>
  );
}

const sameSetting = (a: JobSetting, b: JobSetting) => a.provider === b.provider && a.model === b.model && a.effort === b.effort;

/** The jobs whose setting differs from its default, as Restore defaults lists them (025). */
function changedJobs(view: AiSettingsView): DefaultChange[] {
  return view.jobs
    .filter((row) => !sameSetting(row.setting, row.defaultSetting))
    .map((row) => ({ label: row.label, from: describeSetting(row.setting, view), to: describeSetting(row.defaultSetting, view) }));
}

/** Settings › AI, per job (wireframe app-settings notes 1 and 2; specs/005-llm-providers/contracts/ui.md). */
export function AiSection() {
  const ai = useAiSettings();
  const { view, announcement } = ai;
  const loadError = ai.state.kind === 'error' ? ai.state.error.message : undefined;
  const statusText = announcement?.text ?? (ai.state.kind === 'loading' ? 'Checking the AI providers…' : (loadError ?? ''));
  const tone = announcement?.tone ?? (loadError ? 'error' : 'neutral');
  return (
    <section className="card" aria-labelledby="ai-title">
      <h2 id="ai-title">AI, per job</h2>
      {view?.testMode && <p className="notice-warning">Test mode: AI calls use the fake provider.</p>}
      {view && <CliLines view={view} />}
      {view && <div className="actions"><button type="button" className="button" onClick={() => void ai.refresh()}>Refresh status</button></div>}
      {view && <p className="hint">{WHAT_A_TEST_DOES}</p>}
      {view && <AiTable ai={ai} view={view} />}
      <p className="hint">{LEAVES_THE_MACHINE}</p>
      {view && (
        <div className="actions">
          <button type="button" className="button" disabled={ai.testingAll} onClick={() => void ai.testAll(view.jobs.map((j) => j.job))}>Test all models</button>
          <RestoreDefaults changes={changedJobs(view)} upToDate="Every job uses the defaults." disabled={ai.testingAll} onRestore={() => ai.restore(changedJobs(view))} />
        </div>
      )}
      <p role="status" className={tone === 'error' ? 'status status-error' : tone === 'success' ? 'status status-success' : 'status'}>{statusText}</p>
      {view && <SettingsFiles view={view} />}
    </section>
  );
}

import { STT_DEVICES, type SttDevice, type SttModel, type SttSettingsPatch, type SttStatus, type SttView } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { downloadSttModel, getStt, MicError, restartStt, restoreStt, saveStt, transcribeTest, useRecorder } from '../voice/index.ts';
import { DownloadProgress } from './DownloadProgress.tsx';
import { EngineActions } from './EngineActions.tsx';
import { type DefaultChange, RestoreDefaults } from './RestoreDefaults.tsx';

type Announcement = { text: string; tone: 'success' | 'error' | 'neutral' };
type Result = { ok: true; data: SttView } | { ok: false; error: RequestError };

const DEVICE_LABELS: Record<SttDevice, string> = { auto: 'Automatic (GPU, else CPU)', cuda: 'GPU (CUDA)', cpu: 'CPU' };
const BUSY_STATES = new Set<SttStatus['state']>(['starting', 'loading', 'downloading']);
const POLL_MS = 1000;
const TEST_MS = 5000;
export const SPEECH_PRIVACY = 'Speech to text runs on this computer. Audio never leaves it and is never sent to an AI provider. Only the transcript you send goes to the interviewer.';

/** Load the view, poll while the engine starts or downloads, and apply saves and actions. */
function useSpeechSettings() {
  const [view, setView] = useState<SttView>();
  const [loadError, setLoadError] = useState<string>();
  const [announcement, setAnnouncement] = useState<Announcement>();
  /** A save in flight: the form shows it at once (as Settings › AI does). */
  const [pending, setPending] = useState<SttSettingsPatch>();
  useEffect(() => {
    let active = true;
    void getStt().then((result) => {
      if (!active) return;
      if (result.ok) setView(result.data);
      else setLoadError(result.error.message);
    });
    return () => {
      active = false;
    };
  }, []);
  // While the engine starts, loads or downloads, re-read its status every second.
  const busy = view !== undefined && BUSY_STATES.has(view.status.state);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => void getStt().then((result) => result.ok && setView(result.data)), POLL_MS);
    return () => clearTimeout(timer);
  }, [busy, view]);

  async function apply(run: () => Promise<Result>, done: (view: SttView) => string) {
    const result = await run();
    if (!result.ok) return setAnnouncement({ text: result.error.message, tone: 'error' });
    setView(result.data);
    setAnnouncement({ text: done(result.data), tone: 'success' });
  }
  async function save(patch: SttSettingsPatch, what: string) {
    setPending(patch);
    await apply(() => saveStt(patch), () => `Saved: ${what}.`);
    setPending(undefined);
  }
  return {
    view: view && pending ? { ...view, settings: { ...view.settings, ...pending } } : view,
    loadError,
    announcement,
    setAnnouncement,
    save,
    restart: () => apply(restartStt, (v) => `Restarted. ${v.status.message}`),
    download: () => apply(downloadSttModel, (v) => v.status.message),
    restore: (changed: DefaultChange[]) => apply(restoreStt, () => `Defaults restored: ${changed.map((c) => c.label).join(', ')}.`),
  };
}

function StatusLine({ status, onDownload }: { status: SttStatus; onDownload: () => void }) {
  const [copied, setCopied] = useState(false);
  const tone = status.state === 'failed' || status.state === 'not_installed' ? 'status-error' : status.state === 'ready' ? 'status-success' : '';
  return (
    <div className="speech-status">
      <p><strong>Status:</strong> <span className={tone}>{status.message}</span></p>
      {status.command && (
        <p className="speech-command">
          <code>{status.command}</code>{' '}
          <button type="button" className="button" onClick={() => void navigator.clipboard?.writeText(status.command!).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</button>
        </p>
      )}
      {status.download && <DownloadProgress label="Speech model download" receivedMb={status.download.receivedMb} totalMb={status.download.totalMb} />}
      {status.state === 'download_needed' && (
        <div className="actions"><button type="button" className="button-primary" onClick={onDownload}>{`Download model (about ${status.downloadMb ?? '?'} MB)`}</button></div>
      )}
    </div>
  );
}

function SpeechForm({ view, onSave }: { view: SttView; onSave: (patch: SttSettingsPatch, what: string) => void }) {
  const s = view.settings;
  const model = view.models.find((m) => m.id === s.model);
  return (
    <div className="speech-form">
      <div className="speech-selects">
        <div className="field">
          <label htmlFor="speech-model">Speech model</label>
          <select id="speech-model" className="input select" value={s.model} aria-describedby="speech-model-help" onChange={(e) => onSave({ model: e.target.value as SttModel }, `speech model ${e.target.value}`)}>
            {view.models.map((m) => <option key={m.id} value={m.id}>{`${m.label} (about ${m.sizeMb} MB)`}</option>)}
          </select>
          <p id="speech-model-help" className="hint">{`${model?.label ?? s.model} is chosen. Larger models hear better but are slower; base is faster on computers without an NVIDIA GPU.`}</p>
        </div>
        <div className="field">
          <label htmlFor="speech-device">Device</label>
          <select id="speech-device" className="input select" value={s.device} onChange={(e) => onSave({ device: e.target.value as SttDevice }, `device ${DEVICE_LABELS[e.target.value as SttDevice]}`)}>
            {STT_DEVICES.map((d) => <option key={d} value={d}>{DEVICE_LABELS[d]}</option>)}
          </select>
        </div>
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={s.startAtLaunch} onChange={(e) => onSave({ startAtLaunch: e.target.checked }, e.target.checked ? 'speech to text starts with the app' : 'speech to text starts at your first recording')} />
        Start speech to text when the app starts
      </label>
      <p className="hint">Keeping the audio of your answers is set in <a href="#privacy-title">Privacy</a>.</p>
    </div>
  );
}

const MIC_TEST_HINT = 'Records up to 5 seconds and turns it into text on this computer.';

/** "Passed: heard “…” in 1.2 s", or why it failed (025: a test says what passed). */
function micOutcome(text: string, seconds: string): Announcement {
  const heard = text.trim();
  return heard ? { text: `Passed: heard “${heard}” in ${seconds} s`, tone: 'success' } : { text: `Failed: nothing was heard in ${seconds} s. Check the microphone.`, tone: 'error' };
}

/** Test microphone: record up to 5 s, transcribe it here, show the text and the time taken. */
function MicTest({ announce, hintId }: { announce: (a: Announcement) => void; hintId: string }) {
  const recorder = useRecorder();
  const [phase, setPhase] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const stopRef = useRef<(() => void) | undefined>(undefined);
  async function run() {
    setPhase('recording');
    announce({ text: 'Recording for up to 5 seconds… say a sentence.', tone: 'neutral' });
    try {
      const active = await recorder.start(() => undefined);
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, TEST_MS);
        stopRef.current = () => { clearTimeout(timer); resolve(); };
      });
      const recording = await active.stop();
      setPhase('transcribing');
      announce({ text: 'Transcribing locally…', tone: 'neutral' });
      const started = performance.now();
      const result = await transcribeTest(recording.blob, recording.mime);
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      if (!result.ok) announce({ text: result.error.message, tone: 'error' });
      else announce(micOutcome(result.data.text, seconds));
    } catch (error) {
      announce({ text: error instanceof MicError ? error.message : 'The microphone could not start.', tone: 'error' });
    }
    stopRef.current = undefined;
    setPhase('idle');
  }
  if (phase === 'recording') return <button type="button" className="button" onClick={() => stopRef.current?.()}>Stop</button>;
  return <button type="button" className="button" aria-describedby={hintId} disabled={phase === 'transcribing'} onClick={() => void run()}>Test microphone</button>;
}

function SpeechFiles({ view }: { view: SttView }) {
  return (
    <>
      {view.configErrors.map((e) => (
        <p key={`${e.file}:${e.field}`} className="notice-warning"><code>{e.file}</code> has a problem in "{e.field}": {e.message} The default is used until it is fixed.</p>
      ))}
      <p className="hint">Speech settings are stored in <code>{view.personalFile}</code>; the defaults are in <code>config/stt.yaml</code> and the filler words in <code>config/fillers.yaml</code>.</p>
    </>
  );
}

const MODEL_LABEL = (view: SttView, id: SttModel) => view.models.find((m) => m.id === id)?.label ?? id;
const onOff = (on: boolean) => (on ? 'on' : 'off');

/** The restorable settings that differ from the defaults; keep-audio is Privacy's and stays (025). */
function changedSpeech(view: SttView): DefaultChange[] {
  const { settings: s, defaults: d } = view;
  return [
    s.model !== d.model && { label: 'Speech model', from: MODEL_LABEL(view, s.model), to: MODEL_LABEL(view, d.model) },
    s.device !== d.device && { label: 'Device', from: DEVICE_LABELS[s.device], to: DEVICE_LABELS[d.device] },
    s.startAtLaunch !== d.startAtLaunch && { label: 'Start when the app starts', from: onOff(s.startAtLaunch), to: onOff(d.startAtLaunch) },
  ].filter((c): c is DefaultChange => Boolean(c));
}

function SpeechActions({ view, speech }: { view: SttView; speech: ReturnType<typeof useSpeechSettings> }) {
  return (
    <>
      <EngineActions engine="speech" state={view.status.state} onRestart={() => void speech.restart()} />
      <div className="actions">
        <MicTest announce={speech.setAnnouncement} hintId="speech-mic-hint" />
        <RestoreDefaults changes={changedSpeech(view)} upToDate="Speech to text uses the defaults." onRestore={() => speech.restore(changedSpeech(view))} />
      </div>
      <p id="speech-mic-hint" className="hint">{MIC_TEST_HINT}</p>
    </>
  );
}

/** Settings › Speech to text (wireframe app-settings notes 2 and 5; specs/016-voice-answers/contracts/ui.md). */
export function SpeechSection() {
  const speech = useSpeechSettings();
  const { view, announcement } = speech;
  const statusText = announcement?.text ?? (view ? '' : (speech.loadError ?? 'Checking speech to text…'));
  const tone = announcement?.tone ?? (speech.loadError ? 'error' : 'neutral');
  return (
    <section className="card" aria-labelledby="speech-title">
      <h2 id="speech-title" tabIndex={-1}>Speech to text</h2>
      {view?.testMode && <p className="notice-warning">Test mode: speech to text uses the fake provider.</p>}
      {view && <StatusLine status={view.status} onDownload={() => void speech.download()} />}
      {view && <SpeechForm view={view} onSave={(patch, what) => void speech.save(patch, what)} />}
      {view && <SpeechActions view={view} speech={speech} />}
      <p className="hint">{SPEECH_PRIVACY}</p>
      <p role="status" className={tone === 'error' ? 'status status-error' : tone === 'success' ? 'status status-success' : 'status'}>{statusText}</p>
      {view && <SpeechFiles view={view} />}
    </section>
  );
}
